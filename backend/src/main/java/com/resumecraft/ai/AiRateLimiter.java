package com.resumecraft.ai;

import com.resumecraft.common.RateLimitException;
import com.resumecraft.config.AiProperties;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/**
 * Sliding-window, per-user rate limiter for AI endpoints.
 *
 * <p>State is held in memory, which is appropriate for a single-node deployment.
 * A distributed deployment would swap this for a shared store behind the same
 * {@link #checkAndRecord(UUID)} contract.
 */
@Component
public class AiRateLimiter {

    private final Map<UUID, Deque<Long>> hits = new ConcurrentHashMap<>();
    private final int maxPerHour;
    private final long windowMillis;

    public AiRateLimiter(AiProperties properties) {
        this.maxPerHour = Math.max(1, properties.maxRequestsPerHour());
        this.windowMillis = Duration.ofHours(1).toMillis();
    }

    /** Records a request for the user, throwing when the hourly quota is exhausted. */
    public void checkAndRecord(UUID userId) {
        long now = System.currentTimeMillis();
        long windowStart = now - windowMillis;
        Deque<Long> timestamps = hits.computeIfAbsent(userId, key -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && timestamps.peekFirst() < windowStart) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= maxPerHour) {
                throw new RateLimitException(
                        "You've hit the AI limit of " + maxPerHour + " requests per hour. Please try again later.");
            }
            timestamps.addLast(now);
        }
    }
}
