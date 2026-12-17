package com.resumecraft.resume.importer;

import com.resumecraft.common.BadRequestException;
import com.resumecraft.resume.importer.dto.ParsedResumeResponse;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.apache.tika.Tika;
import org.apache.tika.exception.TikaException;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Extracts text from an uploaded PDF/DOCX with Apache Tika and structures it
 * into an editable resume document.
 *
 * <p>Uploaded files are validated server-side (extension, size and content type)
 * and are never persisted — they only live in memory for the duration of the
 * request. Extracted text is treated purely as data, never as instructions.
 */
@Service
public class ResumeImportService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final int MAX_TEXT_CHARS = 200_000;
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("pdf", "docx");

    private final ResumeTextParser parser;
    private final Tika tika;

    public ResumeImportService(ResumeTextParser parser) {
        this.parser = parser;
        this.tika = new Tika();
        // Keep the full document; the length is capped explicitly below.
        this.tika.setMaxStringLength(-1);
    }

    public ParsedResumeResponse importFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please choose a file to upload.");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new BadRequestException("That file is larger than the 5 MB limit.");
        }

        String fileName = sanitizeFileName(file.getOriginalFilename());
        String extension = extensionOf(fileName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Only PDF and DOCX files are supported.");
        }

        String detectedType;
        try (InputStream input = file.getInputStream()) {
            detectedType = tika.detect(input, fileName);
        } catch (IOException e) {
            throw new BadRequestException("We couldn't read that file. Please try again.");
        }
        if (!isSupportedType(detectedType, extension)) {
            throw new BadRequestException("That file doesn't look like a valid PDF or DOCX document.");
        }

        String text;
        try (InputStream input = file.getInputStream()) {
            text = tika.parseToString(input);
        } catch (IOException | TikaException e) {
            throw new BadRequestException("We couldn't extract any text from that file. "
                    + "Please make sure it is a valid PDF or DOCX document.");
        }

        List<String> warnings = new ArrayList<>();
        String normalized = text == null ? "" : text.strip();
        if (normalized.isBlank()) {
            throw new BadRequestException("We couldn't find any text in that file. "
                    + "If it is a scanned document, try a text-based PDF or DOCX instead.");
        }
        normalized = truncate(normalized, warnings);

        return buildResponse(fileName, normalized, warnings);
    }

    public ParsedResumeResponse parseText(String text) {
        if (text == null || text.isBlank()) {
            throw new BadRequestException("Please provide some text to analyse.");
        }
        List<String> warnings = new ArrayList<>();
        String normalized = truncate(text.strip(), warnings);
        return buildResponse(null, normalized, warnings);
    }

    private ParsedResumeResponse buildResponse(String fileName, String text, List<String> warnings) {
        ResumeTextParser.ParseResult parsed = parser.parse(text);
        List<String> combined = new ArrayList<>(warnings);
        combined.addAll(parsed.warnings());
        return new ParsedResumeResponse(fileName, parsed.data(), text, combined);
    }

    private String truncate(String text, List<String> warnings) {
        if (text.length() <= MAX_TEXT_CHARS) {
            return text;
        }
        warnings.add("The document was very long, so only the first part was analysed.");
        return text.substring(0, MAX_TEXT_CHARS);
    }

    private boolean isSupportedType(String detectedType, String extension) {
        if (detectedType == null || detectedType.isBlank()) {
            return false;
        }
        String type = detectedType.toLowerCase(Locale.ROOT);
        if (type.equals("application/octet-stream")) {
            // Some clients send a generic type; fall back to the extension check.
            return true;
        }
        if (type.contains("pdf")) {
            return "pdf".equals(extension);
        }
        if (type.contains("wordprocessingml") || type.contains("ooxml") || type.equals("application/zip")) {
            return "docx".equals(extension);
        }
        return false;
    }

    private String sanitizeFileName(String original) {
        if (original == null || original.isBlank()) {
            return "resume";
        }
        String name = original.replace('\\', '/');
        int slash = name.lastIndexOf('/');
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.strip();
        if (name.isEmpty()) {
            return "resume";
        }
        return name.length() > 200 ? name.substring(0, 200) : name;
    }

    private String extensionOf(String fileName) {
        int dot = fileName.lastIndexOf('.');
        if (dot < 0 || dot == fileName.length() - 1) {
            return "";
        }
        return fileName.substring(dot + 1).toLowerCase(Locale.ROOT);
    }
}
