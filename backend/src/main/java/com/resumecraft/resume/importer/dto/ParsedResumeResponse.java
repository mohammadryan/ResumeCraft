package com.resumecraft.resume.importer.dto;

import com.resumecraft.resume.dto.ResumeData;
import java.util.List;

/**
 * Result of extracting and structuring an uploaded resume. The parsed
 * {@link ResumeData} is returned for the user to review and correct before it is
 * saved; nothing is persisted by the import endpoints.
 */
public record ParsedResumeResponse(
        String fileName,
        ResumeData data,
        String rawText,
        List<String> warnings
) {
}
