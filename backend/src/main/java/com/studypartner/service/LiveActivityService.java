package com.studypartner.service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

import com.studypartner.dto.request.LiveHeartbeatRequest;
import com.studypartner.dto.response.LiveStatusResponse;

/**
 * Keeps each user's real-time state in memory. Every paired device (PC,
 * phone) sends a heartbeat every few seconds; the dashboard shows the
 * device the user switched windows/apps on most recently.
 */
@Service
public class LiveActivityService {

    private static final long ONLINE_WINDOW_MS = 15_000;

    private record LiveState(
            String key,
            String state,
            String deviceName,
            String appName,
            String windowTitle,
            String category,
            Long subjectId,
            String subjectName,
            long sinceMs,
            long lastSeenMs,
            String segmentStartedAt) {
    }

    private record TopicInfo(
            String topic,
            String subject,
            long updatedMs) {
    }

    // userId -> (deviceId -> latest state)
    private final ConcurrentHashMap<Long, ConcurrentHashMap<Long, LiveState>>
            states = new ConcurrentHashMap<>();

    private final ConcurrentHashMap<Long, TopicInfo> topics =
            new ConcurrentHashMap<>();

    public void heartbeat(
            Long userId,
            Long deviceId,
            String deviceName,
            LiveHeartbeatRequest request) {

        long now = System.currentTimeMillis();

        String state = normalizeState(request.getState());
        String app = clean(request.getAppName(), 150);
        String title = clean(request.getWindowTitle(), 1000);
        String category = clean(request.getCategory(), 20);
        String subjectName = clean(request.getSuggestedSubjectName(), 100);
        String segmentStart = clean(request.getSegmentStartedAt(), 40);

        String key = state + "|" + app + "|" + title;

        ConcurrentHashMap<Long, LiveState> devices =
                states.computeIfAbsent(userId, id -> new ConcurrentHashMap<>());

        devices.compute(deviceId, (id, old) -> {
            boolean continuing = old != null
                    && old.key().equals(key)
                    && now - old.lastSeenMs() <= ONLINE_WINDOW_MS;

            return new LiveState(
                    key,
                    state,
                    clean(deviceName, 100),
                    app,
                    title,
                    category.isEmpty() ? "Neutral" : category,
                    request.getSuggestedSubjectId(),
                    subjectName,
                    continuing ? old.sinceMs() : now,
                    now,
                    segmentStart
            );
        });
    }

    public void setTopic(Long userId, String topic, String subject) {
        topics.put(userId, new TopicInfo(
                clean(topic, 200),
                clean(subject, 100),
                System.currentTimeMillis()
        ));
    }

    public LiveStatusResponse current(Long userId) {
        long now = System.currentTimeMillis();

        TopicInfo topic = topics.get(userId);

        String topicText = topic == null ? "" : topic.topic();
        String topicSubject = topic == null ? "" : topic.subject();
        long topicUpdated = topic == null ? 0 : topic.updatedMs();

        Map<Long, LiveState> devices = states.get(userId);

        if (devices == null || devices.isEmpty()) {
            return new LiveStatusResponse(
                    false, "OFFLINE", "", "", "Neutral",
                    null, "", 0, 0, now, "",
                    topicText, topicSubject, topicUpdated,
                    "", 0
            );
        }

        LiveState best = null;
        boolean bestOnline = false;
        int onlineCount = 0;

        for (LiveState candidate : devices.values()) {
            boolean online = now - candidate.lastSeenMs() <= ONLINE_WINDOW_MS;

            if (online) {
                onlineCount++;
            }

            if (best == null
                    || isBetter(candidate, online, best, bestOnline)) {
                best = candidate;
                bestOnline = online;
            }
        }

        return new LiveStatusResponse(
                bestOnline,
                bestOnline ? best.state() : "OFFLINE",
                best.appName(),
                best.windowTitle(),
                best.category(),
                best.subjectId(),
                best.subjectName(),
                best.sinceMs(),
                best.lastSeenMs(),
                now,
                best.segmentStartedAt(),
                topicText,
                topicSubject,
                topicUpdated,
                best.deviceName(),
                onlineCount
        );
    }

    /**
     * Online beats offline, ACTIVE beats IDLE/PAUSED, and among equals the
     * device whose window changed most recently wins. That keeps the card
     * steady instead of flipping between a PC and a phone every heartbeat.
     */
    private static boolean isBetter(
            LiveState candidate,
            boolean candidateOnline,
            LiveState best,
            boolean bestOnline) {

        if (candidateOnline != bestOnline) {
            return candidateOnline;
        }

        if (!candidateOnline) {
            return candidate.lastSeenMs() > best.lastSeenMs();
        }

        boolean candidateActive = "ACTIVE".equals(candidate.state());
        boolean bestActive = "ACTIVE".equals(best.state());

        if (candidateActive != bestActive) {
            return candidateActive;
        }

        return candidate.sinceMs() > best.sinceMs();
    }

    private static String normalizeState(String value) {
        String state = value == null
                ? "ACTIVE"
                : value.trim().toUpperCase();

        return switch (state) {
            case "IDLE", "PAUSED" -> state;
            default -> "ACTIVE";
        };
    }

    private static String clean(String value, int max) {
        if (value == null) {
            return "";
        }

        String trimmed = value.trim();

        return trimmed.length() > max ? trimmed.substring(0, max) : trimmed;
    }
}
