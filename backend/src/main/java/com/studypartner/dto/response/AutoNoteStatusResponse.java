package com.studypartner.dto.response;

public record AutoNoteStatusResponse(
        boolean geminiConfigured,
        String model,
        boolean enabled,
        String mode,
        long pendingSeconds,
        long pendingRecords,
        long minSeconds,
        long lastRunEpochMs,
        boolean lastGenerated,
        String lastMessage,
        Long lastNoteId,
        long nextCheckEpochMs,
        long serverTimeEpochMs
) {
}
