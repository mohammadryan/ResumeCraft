package com.resumecraft.resume.dto;

import java.time.Instant;
import java.util.UUID;

/** Lightweight projection used by the dashboard list. */
public record ResumeSummaryResponse(
        UUID id,
        String title,
        String templateKey,
        String fullName,
        String headline,
        boolean primary,
        Instant createdAt,
        Instant updatedAt
) {
}
