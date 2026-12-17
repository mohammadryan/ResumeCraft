package com.resumecraft.common;

/**
 * Thrown when a request conflicts with existing state, e.g. a duplicate email (maps to HTTP 409).
 */
public class ConflictException extends RuntimeException {

    public ConflictException(String message) {
        super(message);
    }
}
