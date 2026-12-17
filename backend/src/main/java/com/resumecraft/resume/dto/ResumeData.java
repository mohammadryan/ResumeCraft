package com.resumecraft.resume.dto;

import java.util.List;

/**
 * The editable resume document. Stored as serialized JSON text and validated on
 * the service layer; every list is normalised to a non-null value on write.
 */
public record ResumeData(
        PersonalInfo personal,
        String summary,
        List<EducationItem> education,
        List<ExperienceItem> experience,
        List<ProjectItem> projects,
        List<SkillGroup> skills,
        List<CertificationItem> certifications,
        List<LanguageItem> languages
) {

    public record PersonalInfo(
            String fullName,
            String headline,
            String email,
            String phone,
            String location,
            String website,
            String linkedin,
            String github
    ) {
    }

    public record EducationItem(
            String id,
            String school,
            String degree,
            String field,
            String location,
            String startDate,
            String endDate,
            boolean current,
            String details
    ) {
    }

    public record ExperienceItem(
            String id,
            String company,
            String role,
            String location,
            String startDate,
            String endDate,
            boolean current,
            List<String> bullets
    ) {
    }

    public record ProjectItem(
            String id,
            String name,
            String role,
            String link,
            String startDate,
            String endDate,
            List<String> bullets
    ) {
    }

    public record SkillGroup(
            String id,
            String category,
            List<String> items
    ) {
    }

    public record CertificationItem(
            String id,
            String name,
            String issuer,
            String date,
            String link
    ) {
    }

    public record LanguageItem(
            String id,
            String name,
            String proficiency
    ) {
    }
}
