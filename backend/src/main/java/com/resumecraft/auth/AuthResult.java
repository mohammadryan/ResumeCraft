package com.resumecraft.auth;

import com.resumecraft.user.User;

/**
 * Internal result of an authentication operation, carrying the raw refresh token
 * so the controller can place it in an httpOnly cookie.
 */
public record AuthResult(String accessToken, long expiresInSeconds, String refreshToken, User user) {
}
