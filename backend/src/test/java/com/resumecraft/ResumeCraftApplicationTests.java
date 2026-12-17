package com.resumecraft;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

/**
 * Boots the full application context (H2 + Flyway via the default {@code dev}
 * profile) to catch wiring and configuration regressions.
 */
@SpringBootTest
class ResumeCraftApplicationTests {

    @Test
    void contextLoads() {
    }
}
