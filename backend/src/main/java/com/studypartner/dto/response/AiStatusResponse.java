package com.studypartner.dto.response;

public record AiStatusResponse(
        boolean geminiConfigured,
        String model,
        boolean autoNotesEnabled
) {
}
