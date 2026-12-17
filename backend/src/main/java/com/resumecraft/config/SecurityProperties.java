package com.resumecraft.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Security-related flags bound from {@code app.security.*}.
 */
@ConfigurationProperties(prefix = "app.security")
public record SecurityProperties(
        boolean cookieSecure
) {
}
