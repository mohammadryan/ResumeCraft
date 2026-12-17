package com.resumecraft.auth.dto;

import com.resumecraft.user.dto.UserResponse;

/**
 * Body returned by signup / login / refresh. The refresh token itself is delivered
 * as an httpOnly cookie rather than in the JSON payload.
 */
public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInSeconds,
        UserResponse user
) {
    public AuthResponse(String accessToken, long expiresInSeconds, UserResponse user) {
        this(accessToken, "Bearer", expiresInSeconds, user);
    }
}
