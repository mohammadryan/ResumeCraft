package com.resumecraft.resume.importer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ParseTextRequest(
        @NotBlank(message = "Text is required.")
        @Size(max = 200_000, message = "Text is too long.")
        String text
) {
}
