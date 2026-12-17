package com.resumecraft.common;

/**
 * Thrown when a request is syntactically valid but semantically rejected (maps to HTTP 400).
 */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}
