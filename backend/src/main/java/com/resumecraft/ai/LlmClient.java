package com.resumecraft.ai;

/**
 * Provider-agnostic interface for a chat-style LLM.
 *
 * <p>Every AI feature depends only on this abstraction, so the concrete provider
 * (OpenAI-compatible, Azure, a local model, …) can be swapped without touching the
 * service layer. The API key lives exclusively on the backend and is never sent to
 * the browser.
 */
public interface LlmClient {

    /**
     * Whether the client is ready to serve requests (i.e. an API key is configured).
     */
    boolean isConfigured();

    /**
     * Runs a single-turn completion.
     *
     * @param systemPrompt behavioural instructions the model must always follow
     * @param userPrompt   the task, including untrusted (user-owned) data
     * @return the model's raw text response
     */
    String complete(String systemPrompt, String userPrompt);
}
