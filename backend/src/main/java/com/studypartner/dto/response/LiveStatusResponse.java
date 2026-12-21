package com.studypartner.dto.response;

public record LiveStatusResponse(
        boolean online,
        String state,
        String appName,
        String windowTitle,
        String category,
        Long subjectId,
        String subjectName,
        long sinceEpochMs,
        long lastSeenEpochMs,
        long serverTimeEpochMs,
        String segmentStartedAt,
        String topic,
        String topicSubject,
        long topicUpdatedEpochMs,
        String deviceName,
        int onlineDevices
) {
}
