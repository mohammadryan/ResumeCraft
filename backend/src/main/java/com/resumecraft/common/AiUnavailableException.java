package com.resumecraft.common;

/**
 * Thrown when an AI feature cannot be served: either the server has no API key
 * configured, or the upstream LLM provider failed (maps to HTTP 503).
 */
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message) {
        super(message);
    }
}
