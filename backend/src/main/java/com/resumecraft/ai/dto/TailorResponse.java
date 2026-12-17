package com.resumecraft.ai.dto;

import java.util.List;

/**
 * Result of matching a resume against a job description.
 *
 * @param score            0-100 estimate of how well the resume matches the job
 * @param missingKeywords  important terms from the job description absent from the resume
 * @param reasons          short, human-readable explanations for the score
 * @param summarySuggestion a tailored professional summary (or {@code null} when not enough data)
 * @param skillGroups      skill suggestions derived from the job description and existing content
 * @param notes            clarifications or missing-information requests from the assistant
 */
public record TailorResponse(
        int score,
        List<String> missingKeywords,
        List<String> reasons,
        String summarySuggestion,
        List<SkillSuggestionResponse.SkillGroupSuggestion> skillGroups,
        List<String> notes
) {
}
