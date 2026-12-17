package com.resumecraft.resume.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameResumeRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 160, message = "Title must be at most 160 characters.")
        String title
) {
}
