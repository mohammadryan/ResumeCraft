package com.resumecraft.ai.dto;

/**
 * Lets the frontend know whether AI features are available and which model is used.
 */
public record AiStatusResponse(boolean configured, String model) {
}
