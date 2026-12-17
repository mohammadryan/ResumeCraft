package com.resumecraft.resume.importer;

import com.resumecraft.resume.dto.ResumeData;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

/**
 * Heuristic, rule-based structuring of plain resume text into {@link ResumeData}.
 *
 * <p>The parser only extracts what is literally present in the document — it
 * never invents employers, dates, degrees, skills or metrics. Anything it cannot
 * detect confidently is left blank so the user can fill it in during the review
 * step. Layout heuristics are intentionally conservative; the review screen is
 * the safety net.
 */
@Component
public class ResumeTextParser {

    /** Parsed document plus any messages to surface to the user. */
    public record ParseResult(ResumeData data, List<String> warnings) {
    }

    private static final String[] MONTH_ABBREVIATIONS = {
            "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    };

    private static final Pattern EMAIL =
            Pattern.compile("[A-Za-z0-9._%+'\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}");
    private static final Pattern LINKEDIN =
            Pattern.compile("(?i)(?:https?://)?(?:[a-z]{2,3}\\.)?linkedin\\.com/[^\\s,;|)\\]]+");
    private static final Pattern GITHUB =
            Pattern.compile("(?i)(?:https?://)?(?:[a-z]{2,3}\\.)?github\\.com/[^\\s,;|)\\]]+");
    private static final Pattern URL =
            Pattern.compile("(?i)(?:https?://|www\\.)[^\\s,;|)\\]]+");
    private static final Pattern ANY_URL = Pattern.compile(
            "(?i)(?:(?:https?://|www\\.)?(?:linkedin\\.com|github\\.com)/[^\\s,;|)\\]]+"
                    + "|(?:https?://|www\\.)[^\\s,;|)\\]]+)");
    private static final Pattern PHONE =
            Pattern.compile("(?<![\\w.])\\+?\\d[\\d\\s().\\-]{6,}\\d(?![\\w])");
    private static final Pattern NAME_LINE =
            Pattern.compile("^[\\p{L}][\\p{L}.'\\-]*(?:\\s+[\\p{L}][\\p{L}.'\\-]*){0,4}$");
    private static final Pattern NAME_LABEL =
            Pattern.compile("(?i)^\\s*(?:name|full\\s*name)\\s*[:\\-]\\s*(.+)$");
    private static final Pattern MONTH_YEAR = Pattern.compile(
            "(?i)\\b(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*\\.?\\s*'?(\\d{4}|\\d{2})\\b");
    private static final Pattern NUMERIC_MONTH_YEAR =
            Pattern.compile("\\b(0?[1-9]|1[0-2])[/\\-](\\d{4})\\b");
    private static final Pattern YEAR = Pattern.compile("\\b((?:19|20)\\d{2})\\b");
    private static final Pattern PRESENT =
            Pattern.compile("(?i)\\b(present|current|now|ongoing|to date|till date)\\b");
    private static final Pattern BULLET = Pattern.compile(
            "^\\s*(?:[\\u2022\\u2023\\u25AA\\u25CF\\u25CB\\u25E6\\u2043\\u2219\\u00B7\\-\\*\\+>]\\s+|\\d{1,2}[.)]\\s+)");
    private static final Pattern LOCATION_LINE =
            Pattern.compile("^[\\p{L}][\\p{L}.'\\- ]{1,40},\\s*[\\p{L}][\\p{L}.'\\- ]{1,40}$");
    private static final Pattern DEGREE = Pattern.compile(
            "(?i)\\b(bachelor|master|bsc|b\\.?sc|b\\.?a|ba|msc|m\\.?sc|mba|phd|ph\\.?d|doctor|doctorate"
                    + "|associate|diploma|hnd|meng|beng|b\\.?eng|m\\.?eng|high school|secondary school|ged)\\b");
    private static final Pattern COMPANY_SUFFIX = Pattern.compile(
            "(?i)(inc\\.?|llc|ltd\\.?|limited|corp\\.?|corporation|gmbh|plc|co\\.|company|technologies"
                    + "|solutions|systems|labs?|group|university|college|institute)$");
    private static final Pattern ROLE_WORD = Pattern.compile(
            "(?i)\\b(engineer|developer|programmer|manager|designer|analyst|consultant|specialist"
                    + "|architect|scientist|officer|director|lead|intern|student|administrator|coordinator"
                    + "|associate|assistant|executive|technician|researcher|founder|owner|recruiter|writer)\\b");

    private static final Map<String, String> HEADINGS = buildHeadings();

    public ParseResult parse(String rawText) {
        List<String> warnings = new ArrayList<>();
        List<String> lines = toLines(rawText == null ? "" : rawText);

        List<String> preamble = new ArrayList<>();
        Map<String, List<String>> sections = new LinkedHashMap<>();
        String currentSection = null;

        for (String line : lines) {
            HeadingMatch heading = matchHeading(line, currentSection);
            if (heading != null) {
                currentSection = heading.section();
                if (!"ignore".equals(currentSection) && heading.remainder() != null) {
                    sections.computeIfAbsent(currentSection, key -> new ArrayList<>()).add(heading.remainder());
                }
                continue;
            }
            if (currentSection == null) {
                preamble.add(line);
            } else if (!"ignore".equals(currentSection)) {
                sections.computeIfAbsent(currentSection, key -> new ArrayList<>()).add(line);
            }
        }

        ResumeData.PersonalInfo personal = extractPersonal(rawText == null ? "" : rawText, preamble);

        if (personal.fullName().isBlank()) {
            warnings.add("We couldn't confidently detect your name — please add it in the Basics step.");
        }
        if (personal.email().isBlank() && personal.phone().isBlank()) {
            warnings.add("No email or phone number was detected — add your contact details.");
        }

        String summary = String.join(" ", section(sections, "summary")).strip();
        List<ResumeData.ExperienceItem> experience = parseExperience(section(sections, "experience"));
        List<ResumeData.EducationItem> education = parseEducation(section(sections, "education"));
        List<ResumeData.ProjectItem> projects = parseProjects(section(sections, "projects"));
        List<ResumeData.SkillGroup> skills = parseSkills(section(sections, "skills"));
        List<ResumeData.CertificationItem> certifications = parseCertifications(section(sections, "certifications"));
        List<ResumeData.LanguageItem> languages = parseLanguages(section(sections, "languages"));

        ResumeData data = new ResumeData(
                personal, summary, education, experience, projects, skills, certifications, languages);

        if (summary.isBlank() && experience.isEmpty() && education.isEmpty()
                && projects.isEmpty() && skills.isEmpty()) {
            warnings.add("We couldn't structure much from this document. "
                    + "You can edit the extracted text below and re-run the analysis.");
        }

        return new ParseResult(data, warnings);
    }

    // ------------------------------------------------------------------
    // Personal details
    // ------------------------------------------------------------------

    private ResumeData.PersonalInfo extractPersonal(String rawText, List<String> preamble) {
        String email = firstMatch(EMAIL, rawText);
        String linkedin = normalizeUrl(firstMatch(LINKEDIN, rawText));
        String github = normalizeUrl(firstMatch(GITHUB, rawText));

        String website = "";
        Matcher urlMatcher = URL.matcher(rawText);
        while (urlMatcher.find()) {
            String candidate = urlMatcher.group();
            if (LINKEDIN.matcher(candidate).find() || GITHUB.matcher(candidate).find()
                    || candidate.toLowerCase(Locale.ROOT).contains("linkedin")
                    || candidate.toLowerCase(Locale.ROOT).contains("github")) {
                continue;
            }
            website = normalizeUrl(candidate);
            break;
        }

        String phone = firstPhone(rawText);
        String location = detectLocation(preamble);
        String fullName = detectName(preamble);
        String headline = detectHeadline(preamble, fullName, email, phone);

        return new ResumeData.PersonalInfo(fullName, headline, email, phone, location, website, linkedin, github);
    }

    private String detectName(List<String> preamble) {
        int checked = 0;
        for (String line : preamble) {
            if (checked++ > 6) {
                break;
            }
            for (String segment : splitOnPipes(line)) {
                String candidate = segment.strip();
                Matcher labelled = NAME_LABEL.matcher(candidate);
                if (labelled.matches()) {
                    candidate = labelled.group(1).strip();
                }
                String lower = candidate.toLowerCase(Locale.ROOT);
                if (lower.contains("resume") || lower.contains("curriculum vitae") || lower.equals("cv")) {
                    continue;
                }
                if (candidate.contains("@") || candidate.matches(".*\\d.*")) {
                    continue;
                }
                if (candidate.length() < 2 || candidate.length() > 60) {
                    continue;
                }
                if (!NAME_LINE.matcher(candidate).matches()) {
                    continue;
                }
                if (ROLE_WORD.matcher(candidate).find()) {
                    continue;
                }
                return candidate;
            }
        }
        return "";
    }

    private String detectHeadline(List<String> preamble, String fullName, String email, String phone) {
        boolean seenName = fullName.isBlank();
        int index = 0;
        for (String line : preamble) {
            if (index++ > 8) {
                break;
            }
            if (!seenName) {
                if (line.contains(fullName)) {
                    seenName = true;
                }
                continue;
            }
            for (String segment : splitOnPipes(line)) {
                String candidate = segment.strip();
                if (candidate.isBlank() || candidate.equalsIgnoreCase(fullName)) {
                    continue;
                }
                if (!email.isBlank() && candidate.contains(email)) {
                    continue;
                }
                if (!phone.isBlank() && candidate.contains(phone)) {
                    continue;
                }
                if (candidate.contains("@") || candidate.matches(".*\\d{4,}.*")) {
                    continue;
                }
                if (LOCATION_LINE.matcher(candidate).matches()
                        || NAME_LINE.matcher(candidate).matches() && candidate.contains(fullName)) {
                    continue;
                }
                if (candidate.length() > 80) {
                    continue;
                }
                String lower = candidate.toLowerCase(Locale.ROOT);
                if (lower.equals("resume") || lower.contains("curriculum vitae")) {
                    continue;
                }
                return candidate;
            }
        }
        return "";
    }

    private String detectLocation(List<String> preamble) {
        for (String line : preamble) {
            for (String segment : splitOnPipes(line)) {
                String candidate = segment.strip().replaceAll("^[\\-\\u2013\\u2014\\u2022]+\\s*", "");
                if (candidate.equalsIgnoreCase("remote")) {
                    return "Remote";
                }
                if (candidate.contains("@") || candidate.matches(".*\\d{3,}.*")) {
                    continue;
                }
                if (LOCATION_LINE.matcher(candidate).matches()) {
                    return candidate;
                }
            }
        }
        return "";
    }

    // ------------------------------------------------------------------
    // Sections
    // ------------------------------------------------------------------

    private List<ResumeData.ExperienceItem> parseExperience(List<String> lines) {
        List<Entry> entries = groupEntries(lines);
        return entries.stream()
                .map(this::toExperienceItem)
                .filter(item -> !item.role().isBlank() || !item.company().isBlank()
                        || item.bullets().stream().anyMatch(bullet -> !bullet.isBlank()))
                .toList();
    }

    private List<ResumeData.EducationItem> parseEducation(List<String> lines) {
        List<Entry> entries = groupEntries(lines);
        return entries.stream()
                .map(this::toEducationItem)
                .filter(item -> !item.school().isBlank() || !item.degree().isBlank())
                .toList();
    }

    private List<ResumeData.ProjectItem> parseProjects(List<String> lines) {
        List<Entry> entries = groupEntries(lines);
        return entries.stream()
                .map(this::toProjectItem)
                .filter(item -> !item.name().isBlank())
                .toList();
    }

    private List<ResumeData.SkillGroup> parseSkills(List<String> lines) {
        List<ResumeData.SkillGroup> groups = new ArrayList<>();
        List<String> uncategorised = new ArrayList<>();
        for (String line : lines) {
            String value = stripBullet(line).strip();
            if (value.isBlank()) {
                continue;
            }
            int colon = value.indexOf(':');
            if (colon > 0 && colon <= 40) {
                String category = value.substring(0, colon).strip();
                List<String> items = splitItems(value.substring(colon + 1));
                if (!items.isEmpty()) {
                    groups.add(new ResumeData.SkillGroup(newId(), category, items));
                    continue;
                }
            }
            uncategorised.addAll(splitItems(value));
        }
        if (!uncategorised.isEmpty()) {
            groups.add(new ResumeData.SkillGroup(newId(), "Skills", dedupe(uncategorised)));
        }
        return groups;
    }

    private List<ResumeData.CertificationItem> parseCertifications(List<String> lines) {
        List<ResumeData.CertificationItem> items = new ArrayList<>();
        for (String line : lines) {
            String value = stripBullet(line).strip();
            if (value.isBlank()) {
                continue;
            }
            String date = "";
            Matcher yearMatcher = YEAR.matcher(value);
            if (yearMatcher.find()) {
                date = yearMatcher.group(1);
            }
            String name = value;
            String issuer = "";
            String[] parts = value.split("\\s+[\\u2013\\u2014|]\\s+|\\s+-\\s+|\\s+\\u00b7\\s+", 2);
            if (parts.length == 2) {
                name = parts[0];
                issuer = parts[1];
            }
            if (!date.isEmpty()) {
                name = name.replace(date, " ");
                issuer = issuer.replace(date, " ");
            }
            name = cleanTrailing(name);
            issuer = cleanTrailing(issuer);
            if (name.isBlank()) {
                continue;
            }
            items.add(new ResumeData.CertificationItem(newId(), name, issuer, date, ""));
        }
        return items;
    }

    private List<ResumeData.LanguageItem> parseLanguages(List<String> lines) {
        List<ResumeData.LanguageItem> items = new ArrayList<>();
        for (String line : lines) {
            String value = stripBullet(line).strip();
            if (value.isBlank()) {
                continue;
            }
            for (String rawToken : value.split("\\s*[,;|\\u2022\\u00b7]+\\s*")) {
                String entry = rawToken.strip();
                if (entry.isBlank()) {
                    continue;
                }
                String name = entry;
                String proficiency = "";
                Matcher parenthesised = Pattern.compile("^(.*?)\\s*\\(([^)]+)\\)\\s*$").matcher(entry);
                if (parenthesised.matches()) {
                    name = parenthesised.group(1).strip();
                    proficiency = parenthesised.group(2).strip();
                } else {
                    int colon = entry.indexOf(':');
                    Matcher dashed = Pattern.compile("^(.*?)\\s+[\\u2013\\u2014-]\\s+(.*)$").matcher(entry);
                    if (colon > 0) {
                        name = entry.substring(0, colon).strip();
                        proficiency = entry.substring(colon + 1).strip();
                    } else if (dashed.matches()) {
                        name = dashed.group(1).strip();
                        proficiency = dashed.group(2).strip();
                    }
                }
                if (!name.isBlank()) {
                    items.add(new ResumeData.LanguageItem(newId(), name, proficiency));
                }
            }
        }
        return items;
    }

    // ------------------------------------------------------------------
    // Entry grouping (shared by experience / education / projects)
    // ------------------------------------------------------------------

    private List<Entry> groupEntries(List<String> lines) {
        List<Entry> entries = new ArrayList<>();
        Entry entry = null;
        for (String line : lines) {
            if (isBullet(line)) {
                if (entry == null) {
                    entry = new Entry();
                }
                addBullet(entry, stripBullet(line));
                continue;
            }

            DateSpan span = extractDates(line);
            if (span != null) {
                if (entry == null) {
                    entry = new Entry();
                } else if (entry.hasDate) {
                    entries.add(entry);
                    entry = new Entry();
                }
                entry.startDate = span.start();
                entry.endDate = span.end();
                entry.current = span.current();
                entry.hasDate = true;
                if (!span.remainder().isBlank() && entry.header.size() < 2) {
                    entry.header.add(span.remainder());
                }
                continue;
            }

            if (entry == null) {
                entry = new Entry();
                entry.header.add(line);
            } else if (!entry.hasDate && entry.header.size() < 2) {
                entry.header.add(line);
            } else if (entry.hasDate && looksLikeHeader(line)) {
                // The previous entry is complete (it already has a date) and this
                // line looks like a new job/degree/project title, so start a new entry.
                entries.add(entry);
                entry = new Entry();
                entry.header.add(line);
            } else {
                addBullet(entry, line);
            }
        }
        if (entry != null) {
            entries.add(entry);
        }
        return entries;
    }

    private boolean looksLikeHeader(String line) {
        String value = line.strip();
        if (value.isEmpty() || value.length() > 80 || wordCount(value) > 10) {
            return false;
        }
        return DEGREE.matcher(value).find()
                || ROLE_WORD.matcher(value).find()
                || COMPANY_SUFFIX.matcher(value).find();
    }

    private ResumeData.ExperienceItem toExperienceItem(Entry entry) {
        List<String> header = nonBlank(entry.header);
        String role = "";
        String company = "";
        String location = "";

        if (header.size() >= 2) {
            role = header.get(0);
            String[] companyAndLocation = splitCompanyLocation(header.get(1));
            company = companyAndLocation[0];
            location = companyAndLocation[1];
        } else if (header.size() == 1) {
            String[] roleAndCompany = splitRoleCompany(header.get(0));
            role = roleAndCompany[0];
            String[] companyAndLocation = splitCompanyLocation(roleAndCompany[1]);
            company = companyAndLocation[0];
            location = companyAndLocation[1];
        }

        return new ResumeData.ExperienceItem(
                newId(), company, role, location,
                entry.startDate, entry.current ? "" : entry.endDate, entry.current, cleanBullets(entry.bullets));
    }

    private ResumeData.EducationItem toEducationItem(Entry entry) {
        List<String> header = nonBlank(entry.header);
        String school = "";
        String degree = "";
        String field = "";

        for (String line : header) {
            if (degree.isBlank() && DEGREE.matcher(line).find()) {
                degree = cleanTrailing(line);
                field = extractField(degree);
            } else if (school.isBlank()) {
                school = cleanTrailing(line);
            } else if (degree.isBlank()) {
                degree = cleanTrailing(line);
            }
        }

        String details = String.join("; ", cleanBullets(entry.bullets));
        return new ResumeData.EducationItem(
                newId(), school, degree, field, "",
                entry.startDate, entry.current ? "" : entry.endDate, entry.current, details);
    }

    private ResumeData.ProjectItem toProjectItem(Entry entry) {
        List<String> header = nonBlank(entry.header);
        String name = header.isEmpty() ? "" : header.get(0);
        String role = header.size() > 1 ? header.get(1) : "";
        String link = "";

        String headerText = String.join(" ", header);
        Matcher urlMatcher = ANY_URL.matcher(headerText);
        if (urlMatcher.find()) {
            link = normalizeUrl(urlMatcher.group());
            name = cleanTrailing(name.replace(urlMatcher.group(), " "));
        }

        return new ResumeData.ProjectItem(
                newId(), name, role, link,
                entry.startDate, entry.endDate, cleanBullets(entry.bullets));
    }

    private String[] splitRoleCompany(String text) {
        String value = text.strip();
        String lower = value.toLowerCase(Locale.ROOT);
        String[] separators = {" at ", " @ ", " \u2013 ", " \u2014 ", " | ", " - ", ", "};
        int bestIndex = -1;
        String bestSeparator = null;
        for (String separator : separators) {
            int index = lower.indexOf(separator.toLowerCase(Locale.ROOT));
            if (index > 0 && (bestIndex == -1 || index < bestIndex)) {
                bestIndex = index;
                bestSeparator = separator;
            }
        }
        if (bestSeparator == null) {
            return new String[]{value, ""};
        }
        return new String[]{
                value.substring(0, bestIndex).strip(),
                value.substring(bestIndex + bestSeparator.length()).strip()
        };
    }

    private String[] splitCompanyLocation(String text) {
        String value = cleanTrailing(text);
        if (value.equalsIgnoreCase("remote")) {
            return new String[]{"", "Remote"};
        }
        String company = value;
        String location = "";
        Matcher comma = Pattern.compile("^(.*?),\\s*([\\p{L}][\\p{L}.'\\- ]{1,40})$").matcher(value);
        if (comma.matches() && wordCount(comma.group(2)) <= 4) {
            company = comma.group(1).strip();
            location = comma.group(2).strip();
        }
        // "Acme Corp - San Francisco" → company "Acme Corp", location "San Francisco".
        Matcher dash = Pattern.compile("^(.*?)\\s+[\\u2013\\u2014-]\\s+([\\p{L}][\\p{L}.'\\- ]{1,40})$").matcher(company);
        if (dash.matches() && wordCount(dash.group(2)) <= 3) {
            String place = dash.group(2).strip();
            company = dash.group(1).strip();
            location = location.isEmpty() ? place : place + ", " + location;
        }
        return new String[]{company, location};
    }

    private String extractField(String degree) {
        Matcher in = Pattern.compile("(?i)\\bin\\s+([\\p{L}][\\p{L} &,'\\-/]{2,60})$").matcher(degree);
        if (in.find()) {
            return in.group(1).strip();
        }
        Matcher of = Pattern.compile("(?i)\\bof\\s+([\\p{L}][\\p{L} &,'\\-/]{2,60})$").matcher(degree);
        if (of.find()) {
            return of.group(1).strip();
        }
        return "";
    }

    // ------------------------------------------------------------------
    // Dates
    // ------------------------------------------------------------------

    private DateSpan extractDates(String line) {
        List<Atom> atoms = new ArrayList<>();

        Matcher monthYear = MONTH_YEAR.matcher(line);
        while (monthYear.find()) {
            atoms.add(new Atom(monthYear.start(), monthYear.end(),
                    monthAbbreviation(monthYear.group(1)) + " " + normalizeYear(monthYear.group(2))));
        }
        Matcher numeric = NUMERIC_MONTH_YEAR.matcher(line);
        while (numeric.find()) {
            int monthIndex = Integer.parseInt(numeric.group(1)) - 1;
            if (monthIndex >= 0 && monthIndex < 12) {
                atoms.add(new Atom(numeric.start(), numeric.end(),
                        MONTH_ABBREVIATIONS[monthIndex] + " " + numeric.group(2)));
            }
        }
        Matcher years = YEAR.matcher(line);
        while (years.find()) {
            int start = years.start();
            int end = years.end();
            boolean overlaps = atoms.stream().anyMatch(atom -> start < atom.end() && end > atom.start());
            if (!overlaps) {
                atoms.add(new Atom(start, end, years.group(1)));
            }
        }

        boolean current = PRESENT.matcher(line).find();
        if (atoms.isEmpty()) {
            if (!current) {
                return null;
            }
            String remainder = stripDates(line, List.of());
            if (wordCount(remainder) > 4) {
                return null;
            }
            return new DateSpan("", "Present", true, remainder);
        }

        atoms.sort(Comparator.comparingInt(Atom::start));
        String remainder = stripDates(line, atoms);
        if (wordCount(remainder) > 4) {
            return null;
        }

        String startDate = atoms.get(0).display();
        String endDate;
        if (current) {
            endDate = "Present";
        } else if (atoms.size() >= 2) {
            endDate = atoms.get(atoms.size() - 1).display();
        } else {
            endDate = "";
        }
        return new DateSpan(startDate, endDate, current, remainder);
    }

    private String stripDates(String line, List<Atom> atoms) {
        String value = line;
        if (!atoms.isEmpty()) {
            char[] chars = line.toCharArray();
            for (Atom atom : atoms) {
                for (int i = atom.start(); i < Math.min(atom.end(), chars.length); i++) {
                    chars[i] = ' ';
                }
            }
            value = new String(chars);
        }
        return value
                .replaceAll("(?i)\\b(present|current|now|ongoing|to date|till date)\\b", " ")
                .replaceAll("^[\\s\\-\\u2013\\u2014|,/(]+", "")
                .replaceAll("[\\s\\-\\u2013\\u2014|,/]+$", "")
                .replaceAll("\\s{2,}", " ")
                .strip();
    }

    private String monthAbbreviation(String raw) {
        return switch (raw.toLowerCase(Locale.ROOT)) {
            case "jan" -> "Jan";
            case "feb" -> "Feb";
            case "mar" -> "Mar";
            case "apr" -> "Apr";
            case "may" -> "May";
            case "jun" -> "Jun";
            case "jul" -> "Jul";
            case "aug" -> "Aug";
            case "sep", "sept" -> "Sep";
            case "oct" -> "Oct";
            case "nov" -> "Nov";
            case "dec" -> "Dec";
            default -> raw;
        };
    }

    private String normalizeYear(String raw) {
        return raw.length() == 2 ? "20" + raw : raw;
    }

    // ------------------------------------------------------------------
    // Headings
    // ------------------------------------------------------------------

    private HeadingMatch matchHeading(String line, String currentSection) {
        if (BULLET.matcher(line).find()) {
            return null;
        }
        // Inside a skills section, "Category: item, item" lines are content
        // (e.g. "Languages: Java, Python"), not a new section heading.
        int colon = line.indexOf(':');
        if (colon > 0 && colon <= 40 && !"skills".equals(currentSection)) {
            String canonical = HEADINGS.get(normalizeHeading(line.substring(0, colon)));
            if (canonical != null) {
                String remainder = line.substring(colon + 1).strip();
                return new HeadingMatch(canonical, remainder.isEmpty() ? null : remainder);
            }
        }
        if (line.length() > 48) {
            return null;
        }
        String canonical = HEADINGS.get(normalizeHeading(line));
        if (canonical == null) {
            return null;
        }
        return new HeadingMatch(canonical, null);
    }

    private String normalizeHeading(String value) {
        return value.toUpperCase(Locale.ROOT)
                .replace("&", " AND ")
                .replaceAll("[^A-Z0-9]+", " ")
                .strip()
                .replaceAll("\\s{2,}", " ");
    }

    private static Map<String, String> buildHeadings() {
        Map<String, String> headings = new HashMap<>();
        put(headings, "summary",
                "SUMMARY", "OBJECTIVE", "CAREER OBJECTIVE", "PROFESSIONAL SUMMARY", "PROFILE",
                "PERSONAL PROFILE", "PROFESSIONAL PROFILE", "ABOUT", "ABOUT ME", "OVERVIEW",
                "EXECUTIVE SUMMARY", "CAREER SUMMARY", "PROFILE SUMMARY", "PERSONAL SUMMARY");
        put(headings, "experience",
                "EXPERIENCE", "WORK EXPERIENCE", "PROFESSIONAL EXPERIENCE", "EMPLOYMENT",
                "EMPLOYMENT HISTORY", "WORK HISTORY", "CAREER HISTORY", "RELEVANT EXPERIENCE",
                "PROFESSIONAL BACKGROUND", "WORK AND LEADERSHIP EXPERIENCE");
        put(headings, "education",
                "EDUCATION", "ACADEMIC BACKGROUND", "ACADEMICS", "EDUCATIONAL BACKGROUND",
                "ACADEMIC HISTORY", "EDUCATION AND TRAINING", "EDUCATION AND QUALIFICATIONS",
                "ACADEMIC QUALIFICATIONS");
        put(headings, "projects",
                "PROJECTS", "PROJECT EXPERIENCE", "PERSONAL PROJECTS", "SELECTED PROJECTS",
                "KEY PROJECTS", "SIDE PROJECTS", "ACADEMIC PROJECTS", "TECHNICAL PROJECTS",
                "NOTABLE PROJECTS");
        put(headings, "skills",
                "SKILLS", "TECHNICAL SKILLS", "CORE COMPETENCIES", "COMPETENCIES",
                "AREAS OF EXPERTISE", "EXPERTISE", "TECHNOLOGIES", "TOOLS", "KEY SKILLS",
                "CORE SKILLS", "SKILLS AND INTERESTS", "SKILLS AND TOOLS",
                "TECHNICAL SKILLS AND TOOLS", "TECHNICAL EXPERTISE", "TECHNOLOGIES AND TOOLS",
                "PROGRAMMING LANGUAGES AND TOOLS");
        put(headings, "certifications",
                "CERTIFICATIONS", "CERTIFICATES", "LICENSES", "LICENSES AND CERTIFICATIONS",
                "CERTIFICATIONS AND LICENSES", "COURSES", "TRAINING", "PROFESSIONAL DEVELOPMENT",
                "CERTIFICATIONS AND TRAINING", "LICENSES AND TRAINING");
        put(headings, "languages",
                "LANGUAGES", "LANGUAGE SKILLS", "LANGUAGES AND SKILLS", "LANGUAGES SPOKEN");
        put(headings, "ignore",
                "AWARDS", "HONORS", "HONOURS", "PUBLICATIONS", "INTERESTS", "HOBBIES", "VOLUNTEER",
                "VOLUNTEERING", "VOLUNTEER EXPERIENCE", "VOLUNTEER WORK", "REFERENCES",
                "ACTIVITIES", "EXTRACURRICULAR ACTIVITIES", "ACHIEVEMENTS", "PATENTS",
                "PRESENTATIONS", "ADDITIONAL INFORMATION", "OTHER INFORMATION", "PERSONAL DETAILS",
                "DECLARATION", "NOTE", "NOTES");
        return headings;
    }

    private static void put(Map<String, String> headings, String canonical, String... aliases) {
        for (String alias : aliases) {
            headings.put(alias, canonical);
        }
    }

    // ------------------------------------------------------------------
    // Small helpers
    // ------------------------------------------------------------------

    private List<String> toLines(String raw) {
        String normalized = raw.replace("\r\n", "\n")
                .replace('\r', '\n')
                .replace('\u00A0', ' ')
                .replaceAll("[\\t\\u000B\\f]", " ");
        List<String> lines = new ArrayList<>();
        for (String line : normalized.split("\n")) {
            String trimmed = line.strip().replaceAll("\\s{2,}", " ");
            if (!trimmed.isEmpty()) {
                lines.add(trimmed);
            }
        }
        return lines;
    }

    private List<String> section(Map<String, List<String>> sections, String key) {
        return sections.getOrDefault(key, List.of());
    }

    private boolean isBullet(String line) {
        return BULLET.matcher(line).find();
    }

    private String stripBullet(String line) {
        return line.replaceFirst(
                "^\\s*(?:[\\u2022\\u2023\\u25AA\\u25CF\\u25CB\\u25E6\\u2043\\u2219\\u00B7\\-\\*\\+>]\\s+|\\d{1,2}[.)]\\s+)",
                "").strip();
    }

    private void addBullet(Entry entry, String line) {
        String value = line.strip();
        if (!value.isBlank()) {
            entry.bullets.add(value);
        }
    }

    private List<String> cleanBullets(List<String> bullets) {
        return bullets.stream()
                .map(String::strip)
                .filter(value -> !value.isBlank())
                .toList();
    }

    private List<String> splitItems(String text) {
        List<String> items = new ArrayList<>();
        for (String part : text.split("\\s*[,;|\\u2022\\u00b7\\u2023]+\\s*")) {
            String value = cleanTrailing(part.replaceAll("^[\\-\\u2013\\u2014*\\u2022]+\\s*", ""));
            if (!value.isBlank() && value.length() <= 60) {
                items.add(value);
            }
        }
        return dedupe(items);
    }

    private List<String> splitOnPipes(String line) {
        List<String> parts = new ArrayList<>();
        for (String part : line.split("\\s*[|\\u2022\\u00b7]\\s*")) {
            if (!part.isBlank()) {
                parts.add(part);
            }
        }
        return parts.isEmpty() ? List.of(line) : parts;
    }

    private List<String> nonBlank(List<String> values) {
        return values.stream().map(String::strip).filter(value -> !value.isBlank()).toList();
    }

    private List<String> dedupe(List<String> values) {
        List<String> result = new ArrayList<>();
        for (String value : values) {
            boolean exists = result.stream().anyMatch(existing -> existing.equalsIgnoreCase(value));
            if (!exists) {
                result.add(value);
            }
        }
        return result;
    }

    private String cleanTrailing(String value) {
        return value.replaceAll("[\\s,\\-\\u2013\\u2014|\\u2022]+$", "").strip();
    }

    private int wordCount(String value) {
        String trimmed = value.strip();
        if (trimmed.isEmpty()) {
            return 0;
        }
        return trimmed.split("\\s+").length;
    }

    private String firstMatch(Pattern pattern, String text) {
        Matcher matcher = pattern.matcher(text);
        return matcher.find() ? matcher.group().strip() : "";
    }

    private String firstPhone(String text) {
        Matcher matcher = PHONE.matcher(text);
        while (matcher.find()) {
            String candidate = matcher.group().strip();
            if (candidate.contains("@")) {
                continue;
            }
            String digits = candidate.replaceAll("\\D", "");
            if (digits.length() >= 7 && digits.length() <= 15) {
                return candidate;
            }
        }
        return "";
    }

    private String normalizeUrl(String url) {
        String value = url.strip();
        if (value.isEmpty()) {
            return "";
        }
        String lower = value.toLowerCase(Locale.ROOT);
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            return "https://" + value;
        }
        return value;
    }

    private String newId() {
        return UUID.randomUUID().toString();
    }

    private record Atom(int start, int end, String display) {
    }

    private record DateSpan(String start, String end, boolean current, String remainder) {
    }

    private record HeadingMatch(String section, String remainder) {
    }

    private static final class Entry {
        private final List<String> header = new ArrayList<>();
        private final List<String> bullets = new ArrayList<>();
        private String startDate = "";
        private String endDate = "";
        private boolean current;
        private boolean hasDate;
    }
}
