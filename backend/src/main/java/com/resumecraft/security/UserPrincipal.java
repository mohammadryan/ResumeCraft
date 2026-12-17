package com.resumecraft.security;

import java.util.UUID;

/**
 * Authenticated principal placed on the Spring Security context by the JWT filter.
 */
public record UserPrincipal(UUID id, String email) {
}
