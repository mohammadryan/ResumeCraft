package com.resumecraft.common;

/**
 * Thrown when a user exceeds the AI request quota (maps to HTTP 429).
 */
public class RateLimitException extends RuntimeException {

    public RateLimitException(String message) {
        super(message);
    }
}
