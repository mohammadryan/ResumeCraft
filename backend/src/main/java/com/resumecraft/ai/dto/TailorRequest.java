package com.resumecraft.ai.dto;

import com.resumecraft.resume.dto.ResumeData;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body for {@code POST /api/ai/tailor}: the resume plus the job description to
 * match it against.
 */
public record TailorRequest(
        @NotNull(message = "Resume data is required.")
        ResumeData data,

        @NotBlank(message = "Please paste a job description.")
        @Size(max = 8000, message = "Job description is too long (max 8000 characters).")
        String jobDescription
) {
}
