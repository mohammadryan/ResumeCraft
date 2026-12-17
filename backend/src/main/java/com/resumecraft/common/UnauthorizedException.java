package com.resumecraft.common;

/**
 * Thrown when a request cannot be authenticated (maps to HTTP 401).
 */
public class UnauthorizedException extends RuntimeException {

    public UnauthorizedException(String message) {
        super(message);
    }
}
