package com.resumecraft.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * AI configuration bound from {@code app.ai.*}.
 *
 * <p>The API key is read from the environment and never exposed to the frontend;
 * all LLM calls happen on the backend.
 */
@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(
        String provider,
        String baseUrl,
        String apiKey,
        String model,
        int timeoutSeconds,
        int maxRequestsPerHour
) {
    public boolean hasApiKey() {
        return apiKey != null && !apiKey.isBlank();
    }
}
