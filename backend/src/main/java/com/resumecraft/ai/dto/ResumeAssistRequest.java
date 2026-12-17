package com.resumecraft.ai.dto;

import com.resumecraft.resume.dto.ResumeData;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body for AI endpoints that reason over the whole resume (summary, skills).
 */
public record ResumeAssistRequest(
        @NotNull(message = "Resume data is required.")
        ResumeData data,

        @Size(max = 8000, message = "Job description is too long (max 8000 characters).")
        String jobDescription
) {
}
