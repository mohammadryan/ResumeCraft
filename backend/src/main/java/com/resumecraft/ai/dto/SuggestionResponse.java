package com.resumecraft.ai.dto;

import java.util.List;

/**
 * A single before/after suggestion the user can accept, edit or reject.
 *
 * @param original   the text the user already had (never changed by the AI)
 * @param suggestion the AI's proposed replacement
 * @param notes      clarifications or missing-information requests from the assistant
 */
public record SuggestionResponse(
        String original,
        String suggestion,
        List<String> notes
) {
}
