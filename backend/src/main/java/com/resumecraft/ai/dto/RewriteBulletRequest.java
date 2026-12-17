package com.resumecraft.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Body for {@code POST /api/ai/rewrite-bullet}. The optional job description lets
 * the same endpoint also act as a "tailor this bullet" action.
 */
public record RewriteBulletRequest(
        @NotBlank(message = "Bullet text is required.")
        @Size(max = 1000, message = "Bullet text is too long (max 1000 characters).")
        String bullet,

        @Size(max = 200, message = "Role is too long.")
        String role,

        @Size(max = 200, message = "Company is too long.")
        String company,

        @Size(max = 8000, message = "Job description is too long (max 8000 characters).")
        String jobDescription
) {
}
