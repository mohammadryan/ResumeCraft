package com.resumecraft.auth;

import com.resumecraft.common.UnauthorizedException;
import com.resumecraft.config.JwtProperties;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Issues, rotates and revokes opaque refresh tokens.
 */
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository repository;
    private final Duration ttl;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository repository, JwtProperties properties) {
        this.repository = repository;
        this.ttl = properties.refreshTokenTtl();
    }

    @Transactional
    public String issue(UUID userId) {
        byte[] bytes = new byte[48];
        random.nextBytes(bytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        persist(userId, rawToken);
        return rawToken;
    }

    /**
     * Validates the presented token, revokes it and returns a freshly issued one (rotation).
     */
    @Transactional
    public RotatedToken rotate(String rawToken) {
        RefreshToken token = repository.findByTokenHash(TokenHasher.sha256(rawToken))
                .orElseThrow(() -> new UnauthorizedException("Invalid refresh token."));
        if (token.isRevoked() || token.getExpiresAt().isBefore(Instant.now())) {
            throw new UnauthorizedException("Refresh token has expired or been revoked.");
        }
        token.setRevoked(true);
        repository.save(token);
        return new RotatedToken(token.getUserId(), issue(token.getUserId()));
    }

    @Transactional
    public void revoke(String rawToken) {
        repository.findByTokenHash(TokenHasher.sha256(rawToken)).ifPresent(token -> {
            token.setRevoked(true);
            repository.save(token);
        });
    }

    @Transactional
    public void revokeAllForUser(UUID userId) {
        var tokens = repository.findByUserId(userId);
        tokens.forEach(token -> token.setRevoked(true));
        repository.saveAll(tokens);
    }

    public Duration ttl() {
        return ttl;
    }

    private void persist(UUID userId, String rawToken) {
        RefreshToken entity = new RefreshToken();
        entity.setId(UUID.randomUUID());
        entity.setUserId(userId);
        entity.setTokenHash(TokenHasher.sha256(rawToken));
        entity.setExpiresAt(Instant.now().plus(ttl));
        entity.setRevoked(false);
        entity.setCreatedAt(Instant.now());
        repository.save(entity);
    }

    public record RotatedToken(UUID userId, String rawToken) {
    }
}
