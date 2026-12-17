package com.resumecraft.resume;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.resumecraft.common.BadRequestException;
import com.resumecraft.common.NotFoundException;
import com.resumecraft.resume.dto.ResumeData;
import com.resumecraft.resume.dto.ResumeResponse;
import com.resumecraft.resume.dto.ResumeSummaryResponse;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResumeService {

    /** Template keys accepted by the API; the gallery builds on top of these. */
    public static final Set<String> TEMPLATE_KEYS =
            new LinkedHashSet<>(List.of("classic", "modern", "minimal", "creative", "student"));

    private static final String DEFAULT_TEMPLATE = "classic";

    private final ResumeRepository repository;
    private final ObjectMapper objectMapper;

    public ResumeService(ResumeRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public List<ResumeSummaryResponse> list(UUID userId) {
        return repository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(this::toSummary)
                .toList();
    }

    @Transactional(readOnly = true)
    public ResumeResponse get(UUID userId, UUID resumeId) {
        Resume resume = requireOwned(userId, resumeId);
        return ResumeResponse.from(resume, read(resume.getData()));
    }

    @Transactional
    public ResumeResponse create(UUID userId, String title, String templateKey, ResumeData data) {
        String template = resolveTemplate(templateKey);
        Resume resume = new Resume(userId, title.trim(), template, write(normalize(data)));
        return ResumeResponse.from(repository.save(resume), read(resume.getData()));
    }

    @Transactional
    public ResumeResponse update(UUID userId, UUID resumeId, String title, String templateKey, ResumeData data) {
        Resume resume = requireOwned(userId, resumeId);
        resume.setTitle(title.trim());
        resume.setTemplateKey(resolveTemplate(templateKey));
        resume.setData(write(normalize(data)));
        return ResumeResponse.from(repository.save(resume), read(resume.getData()));
    }

    @Transactional
    public ResumeResponse rename(UUID userId, UUID resumeId, String title) {
        Resume resume = requireOwned(userId, resumeId);
        resume.setTitle(title.trim());
        return ResumeResponse.from(repository.save(resume), read(resume.getData()));
    }

    @Transactional
    public ResumeResponse duplicate(UUID userId, UUID resumeId) {
        Resume source = requireOwned(userId, resumeId);
        String copyTitle = buildCopyTitle(source.getTitle());
        Resume copy = new Resume(userId, copyTitle, source.getTemplateKey(), source.getData());
        return ResumeResponse.from(repository.save(copy), read(copy.getData()));
    }

    @Transactional
    public void delete(UUID userId, UUID resumeId) {
        Resume resume = requireOwned(userId, resumeId);
        repository.delete(resume);
    }

    private Resume requireOwned(UUID userId, UUID resumeId) {
        return repository.findByIdAndUserId(resumeId, userId)
                .orElseThrow(() -> new NotFoundException("Resume not found."));
    }

    private String buildCopyTitle(String original) {
        String base = original.replaceAll(" \\(copy( \\d+)?\\)$", "");
        String candidate = base + " (copy)";
        if (candidate.length() > 160) {
            candidate = candidate.substring(0, 160);
        }
        return candidate;
    }

    private String resolveTemplate(String templateKey) {
        if (templateKey == null || templateKey.isBlank()) {
            return DEFAULT_TEMPLATE;
        }
        String normalized = templateKey.trim().toLowerCase();
        if (!TEMPLATE_KEYS.contains(normalized)) {
            throw new BadRequestException("Unknown template: " + templateKey);
        }
        return normalized;
    }

    private ResumeSummaryResponse toSummary(Resume resume) {
        ResumeData data = read(resume.getData());
        String fullName = data.personal() != null ? data.personal().fullName() : null;
        String headline = data.personal() != null ? data.personal().headline() : null;
        return new ResumeSummaryResponse(
                resume.getId(),
                resume.getTitle(),
                resume.getTemplateKey(),
                fullName,
                headline,
                resume.isPrimary(),
                resume.getCreatedAt(),
                resume.getUpdatedAt()
        );
    }

    private ResumeData normalize(ResumeData data) {
        if (data == null) {
            return emptyData();
        }
        return new ResumeData(
                data.personal() != null ? data.personal() : emptyData().personal(),
                data.summary() != null ? data.summary() : "",
                data.education() != null ? data.education() : List.of(),
                data.experience() != null ? data.experience() : List.of(),
                data.projects() != null ? data.projects() : List.of(),
                data.skills() != null ? data.skills() : List.of(),
                data.certifications() != null ? data.certifications() : List.of(),
                data.languages() != null ? data.languages() : List.of()
        );
    }

    private ResumeData emptyData() {
        return new ResumeData(
                new ResumeData.PersonalInfo("", "", "", "", "", "", "", ""),
                "",
                new ArrayList<>(),
                new ArrayList<>(),
                new ArrayList<>(),
                new ArrayList<>(),
                new ArrayList<>(),
                new ArrayList<>()
        );
    }

    private String write(ResumeData data) {
        try {
            return objectMapper.writeValueAsString(data);
        } catch (JsonProcessingException e) {
            throw new BadRequestException("Resume content could not be processed.");
        }
    }

    private ResumeData read(String json) {
        if (json == null || json.isBlank()) {
            return emptyData();
        }
        try {
            return objectMapper.readValue(json, ResumeData.class);
        } catch (JsonProcessingException e) {
            throw new BadRequestException("Stored resume content is not readable.");
        }
    }
}
