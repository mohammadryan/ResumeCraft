package com.resumecraft.common;

/**
 * Thrown when a requested resource does not exist or is not owned by the caller (maps to HTTP 404).
 */
public class NotFoundException extends RuntimeException {

    public NotFoundException(String message) {
        super(message);
    }
}
