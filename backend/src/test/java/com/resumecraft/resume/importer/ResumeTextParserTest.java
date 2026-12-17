package com.resumecraft.resume.importer;

import static org.assertj.core.api.Assertions.assertThat;

import com.resumecraft.resume.dto.ResumeData;
import java.util.List;
import org.junit.jupiter.api.Test;

/**
 * Regression tests for the heuristics that were fixed while building the import
 * feature: section separation, entry grouping, company/location splitting and
 * scheme-less project links.
 */
class ResumeTextParserTest {

    private final ResumeTextParser parser = new ResumeTextParser();

    private static final String RESUME = """
            Jane Doe
            Senior Software Engineer
            jane.doe@example.com | +1 415 555 0100 | San Francisco, CA
            linkedin.com/in/janedoe | github.com/janedoe

            SUMMARY
            Backend engineer with eight years building distributed systems.

            EXPERIENCE
            Senior Software Engineer
            Acme Corp - San Francisco, CA
            Jan 2020 - Present
            - Led the migration of the billing service to an event-driven design.
            - Mentored four engineers across two teams.

            Software Engineer
            Globex Inc
            Jun 2016 - Dec 2019
            - Built internal tooling used by the whole support organisation.

            EDUCATION
            B.Sc. Computer Science
            Massachusetts Institute of Technology
            2012 - 2016

            PROJECTS
            ResumeCraft
            github.com/janedoe/resumecraft
            - Generated ATS-friendly resumes from structured data.

            SKILLS
            Languages: Java, Python, TypeScript
            Cloud: AWS, Docker

            CERTIFICATIONS
            AWS Certified Solutions Architect - Amazon Web Services - 2021

            LANGUAGES
            English (Native)
            Spanish (B2)
            """;

    @Test
    void extractsContactDetails() {
        ResumeData data = parser.parse(RESUME).data();

        assertThat(data.personal().fullName()).isEqualTo("Jane Doe");
        assertThat(data.personal().email()).isEqualTo("jane.doe@example.com");
        assertThat(data.personal().linkedin()).contains("linkedin.com/in/janedoe");
        assertThat(data.personal().github()).contains("github.com/janedoe");
    }

    @Test
    void groupsEachRoleIntoItsOwnEntry() {
        List<ResumeData.ExperienceItem> experience = parser.parse(RESUME).data().experience();

        assertThat(experience).hasSize(2);
        assertThat(experience.get(0).role()).isEqualTo("Senior Software Engineer");
        assertThat(experience.get(0).bullets()).hasSize(2);
        assertThat(experience.get(1).role()).isEqualTo("Software Engineer");
        assertThat(experience.get(1).company()).isEqualTo("Globex Inc");
        assertThat(experience.get(1).bullets()).hasSize(1);
    }

    @Test
    void splitsCompanyFromLocationOnADash() {
        ResumeData.ExperienceItem first = parser.parse(RESUME).data().experience().get(0);

        assertThat(first.company()).isEqualTo("Acme Corp");
        assertThat(first.location()).isEqualTo("San Francisco, CA");
        assertThat(first.current()).isTrue();
    }

    @Test
    void keepsSkillsInsideTheSkillsSectionRatherThanLeakingIntoLanguages() {
        ResumeData data = parser.parse(RESUME).data();

        // "Languages: Java, Python" is a skill category, not the languages section.
        assertThat(data.skills()).isNotEmpty();
        List<String> skillItems = data.skills().stream().flatMap(group -> group.items().stream()).toList();
        assertThat(skillItems).contains("Java", "Python", "TypeScript", "AWS", "Docker");

        // The languages section is parsed on its own.
        assertThat(data.languages()).extracting(ResumeData.LanguageItem::name)
                .contains("English", "Spanish")
                .doesNotContain("Java");
    }

    @Test
    void capturesSchemeLessProjectLinks() {
        List<ResumeData.ProjectItem> projects = parser.parse(RESUME).data().projects();

        assertThat(projects).hasSize(1);
        assertThat(projects.get(0).name()).isEqualTo("ResumeCraft");
        assertThat(projects.get(0).link()).contains("github.com/janedoe/resumecraft");
    }

    @Test
    void extractsEducationAndCertifications() {
        ResumeData data = parser.parse(RESUME).data();

        assertThat(data.education()).hasSize(1);
        assertThat(data.education().get(0).school()).contains("Massachusetts Institute of Technology");

        assertThat(data.certifications()).hasSize(1);
        assertThat(data.certifications().get(0).name()).contains("AWS Certified Solutions Architect");
        assertThat(data.certifications().get(0).date()).isEqualTo("2021");
    }
}
