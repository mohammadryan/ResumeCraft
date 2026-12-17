package com.resumecraft.resume.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateResumeRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 160, message = "Title must be at most 160 characters.")
        String title,

        @NotBlank(message = "Template is required.")
        String templateKey,

        @Valid
        ResumeData data
) {
}
