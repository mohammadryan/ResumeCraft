package com.resumecraft.resume.dto;

import com.resumecraft.resume.Resume;
import java.time.Instant;
import java.util.UUID;

public record ResumeResponse(
        UUID id,
        String title,
        String templateKey,
        ResumeData data,
        boolean primary,
        Instant createdAt,
        Instant updatedAt
) {

    public static ResumeResponse from(Resume resume, ResumeData data) {
        return new ResumeResponse(
                resume.getId(),
                resume.getTitle(),
                resume.getTemplateKey(),
                data,
                resume.isPrimary(),
                resume.getCreatedAt(),
                resume.getUpdatedAt()
        );
    }
}
