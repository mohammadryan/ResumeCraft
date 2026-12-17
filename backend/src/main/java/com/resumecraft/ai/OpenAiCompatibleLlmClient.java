package com.resumecraft.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.resumecraft.common.AiUnavailableException;
import com.resumecraft.config.AiProperties;
import java.net.URI;
import java.net.http.HttpClient;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

/**
 * {@link LlmClient} implementation for any OpenAI-compatible
 * {@code /chat/completions} endpoint (OpenAI, Azure OpenAI, Groq, Together, Ollama, …).
 *
 * <p>Configuration comes from {@code app.ai.*}; the API key is read from the
 * environment and never logged or returned to the client.
 */
@Component
public class OpenAiCompatibleLlmClient implements LlmClient {

    private static final Logger log = LoggerFactory.getLogger(OpenAiCompatibleLlmClient.class);

    private final AiProperties properties;
    private final RestClient restClient;
    private final String completionsUrl;

    public OpenAiCompatibleLlmClient(AiProperties properties) {
        this.properties = properties;
        Duration timeout = Duration.ofSeconds(Math.max(5, properties.timeoutSeconds()));
        HttpClient httpClient = HttpClient.newBuilder().connectTimeout(timeout).build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(timeout);
        this.restClient = RestClient.builder().requestFactory(requestFactory).build();
        this.completionsUrl = trimTrailingSlash(properties.baseUrl()) + "/chat/completions";
    }

    @Override
    public boolean isConfigured() {
        return properties.hasApiKey();
    }

    @Override
    public String complete(String systemPrompt, String userPrompt) {
        if (!isConfigured()) {
            throw new AiUnavailableException(
                    "AI features are not configured on this server. Add an AI_API_KEY to enable them.");
        }

        Map<String, Object> body = Map.of(
                "model", properties.model(),
                "temperature", 0.2,
                "messages", List.of(
                        Map.of("role", "system", "content", systemPrompt),
                        Map.of("role", "user", "content", userPrompt)));

        JsonNode response;
        try {
            response = restClient.post()
                    .uri(URI.create(completionsUrl))
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + properties.apiKey())
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
        } catch (RestClientResponseException ex) {
            log.warn("AI provider returned {}: {}", ex.getStatusCode(), ex.getResponseBodyAsString());
            throw new AiUnavailableException("The AI service returned an error. Please try again shortly.");
        } catch (RestClientException ex) {
            log.warn("AI provider request failed", ex);
            throw new AiUnavailableException("We couldn't reach the AI service. Please try again shortly.");
        }

        String content = extractContent(response);
        if (content.isBlank()) {
            throw new AiUnavailableException("The AI service returned an empty response. Please try again.");
        }
        return content;
    }

    private String extractContent(JsonNode response) {
        if (response == null) {
            throw new AiUnavailableException("The AI service returned an unexpected response.");
        }
        JsonNode choices = response.path("choices");
        if (!choices.isArray() || choices.isEmpty()) {
            throw new AiUnavailableException("The AI service returned an unexpected response.");
        }
        JsonNode message = choices.get(0).path("message").path("content");
        return message.isMissingNode() || message.isNull() ? "" : message.asText("");
    }

    private String trimTrailingSlash(String value) {
        if (value == null || value.isBlank()) {
            return "https://api.openai.com/v1";
        }
        String trimmed = value.strip();
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        return trimmed;
    }
}
