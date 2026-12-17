package com.resumecraft.ai.dto;

import java.util.List;

/**
 * Suggested skill groups. The user reviews and selects which groups to add.
 */
public record SkillSuggestionResponse(
        List<SkillGroupSuggestion> groups,
        List<String> notes
) {

    public record SkillGroupSuggestion(String category, List<String> items) {
    }
}
