package com.resumecraft.auth;

import com.resumecraft.config.SecurityProperties;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

/**
 * Builds the httpOnly refresh-token cookie. Scoped to {@code /api/auth} so it is
 * only ever sent to the auth endpoints.
 */
@Component
public class RefreshCookieFactory {

    public static final String COOKIE_NAME = "rc_refresh";
    private static final String COOKIE_PATH = "/api/auth";

    private final boolean secure;
    private final Duration ttl;

    public RefreshCookieFactory(SecurityProperties securityProperties, RefreshTokenService refreshTokenService) {
        this.secure = securityProperties.cookieSecure();
        this.ttl = refreshTokenService.ttl();
    }

    public ResponseCookie create(String rawToken) {
        return base(rawToken).maxAge(ttl).build();
    }

    public ResponseCookie clear() {
        return base("").maxAge(0).build();
    }

    private ResponseCookie.ResponseCookieBuilder base(String value) {
        return ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Lax")
                .path(COOKIE_PATH);
    }
}
