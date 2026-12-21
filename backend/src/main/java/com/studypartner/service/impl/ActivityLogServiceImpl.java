package com.studypartner.service.impl;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.studypartner.dto.request.ActivityLogRequest;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.ActivityLog;
import com.studypartner.entity.Subject;
import com.studypartner.entity.User;
import com.studypartner.repository.ActivityLogRepository;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.ActivityLogService;

@Service
public class ActivityLogServiceImpl implements ActivityLogService {

    private static final Set<String> ALLOWED_CATEGORIES =
            Set.of("Study", "Distraction", "Neutral");

    private final ActivityLogRepository activityLogRepository;
    private final UserRepository userRepository;
    private final SubjectRepository subjectRepository;

    public ActivityLogServiceImpl(
            ActivityLogRepository activityLogRepository,
            UserRepository userRepository,
            SubjectRepository subjectRepository) {

        this.activityLogRepository = activityLogRepository;
        this.userRepository = userRepository;
        this.subjectRepository = subjectRepository;
    }

    @Override
    @Transactional
    public ActivityLog saveActivity(
            String email,
            ActivityLogRequest request) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        validateActivity(request);

        ActivityLog activityLog = createActivity(user, request);

        return activityLogRepository.save(activityLog);
    }

    @Override
    @Transactional
    public ActivityLog saveDeviceActivity(
            ActivityDevice device,
            ActivityLogRequest request) {

        if (device == null || device.getUser() == null) {
            throw new IllegalArgumentException(
                    "Authenticated device is required");
        }

        if (request.getSourceRecordId() == null) {
            throw new IllegalArgumentException(
                    "Source record ID is required for device uploads");
        }

        validateActivity(request);

        Long deviceId = device.getId();
        Long sourceRecordId = request.getSourceRecordId();

        return activityLogRepository
                .findByDevice_IdAndSourceRecordId(
                        deviceId,
                        sourceRecordId
                )
                .orElseGet(() -> {
                    ActivityLog activityLog =
                            createActivity(device.getUser(), request);

                    activityLog.setDevice(device);
                    activityLog.setSourceRecordId(sourceRecordId);

                    if (request.getSuggestedSubjectId() != null) {
    subjectRepository.findByIdAndUser_Id(
            request.getSuggestedSubjectId(),
            device.getUser().getId()
    ).ifPresent(suggestedSubject -> {
        activityLog.setSuggestedSubject(suggestedSubject);
        activityLog.setSuggestionScore(
                request.getSuggestionScore()
        );
        activityLog.setSuggestionStatus("PENDING");
    });
}

                    return activityLogRepository.save(activityLog);
                });
    }

    @Override
    @Transactional(readOnly = true)
    public List<ActivityLog> getActivities(String email) {

        return activityLogRepository
                .findByUser_EmailOrderByStartedAtDesc(email);
    }

    @Override
    @Transactional
    public ActivityLog assignSubject(
            String email,
            Long activityId,
            Long subjectId) {

        ActivityLog activityLog = getOwnedActivity(email, activityId);

        if (subjectId == null) {
            activityLog.setSubject(null);
            return activityLogRepository.save(activityLog);
        }

        Long userId = activityLog.getUser().getId();

        Subject subject = subjectRepository
                .findByIdAndUser_Id(subjectId, userId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Subject not found for this user"));

        activityLog.setSubject(subject);

        if (activityLog.getSuggestedSubject() != null
                && "PENDING".equals(activityLog.getSuggestionStatus())) {
            activityLog.setSuggestionStatus("REJECTED");
        }

        return activityLogRepository.save(activityLog);
    }

    @Override
    @Transactional
    public ActivityLog acceptSuggestion(
            String email,
            Long activityId) {

        ActivityLog activityLog = getOwnedActivity(email, activityId);

        if (activityLog.getSuggestedSubject() == null
                || !"PENDING".equals(activityLog.getSuggestionStatus())) {
            throw new IllegalArgumentException(
                    "No pending subject suggestion exists for this activity");
        }

        activityLog.setSubject(activityLog.getSuggestedSubject());
        activityLog.setSuggestionStatus("ACCEPTED");

        return activityLogRepository.save(activityLog);
    }

    @Override
    @Transactional
    public ActivityLog rejectSuggestion(
            String email,
            Long activityId) {

        ActivityLog activityLog = getOwnedActivity(email, activityId);

        if (activityLog.getSuggestedSubject() == null
                || !"PENDING".equals(activityLog.getSuggestionStatus())) {
            throw new IllegalArgumentException(
                    "No pending subject suggestion exists for this activity");
        }

        activityLog.setSuggestionStatus("REJECTED");

        return activityLogRepository.save(activityLog);
    }

    private ActivityLog getOwnedActivity(
            String email,
            Long activityId) {

        return activityLogRepository
                .findByIdAndUser_Email(activityId, email)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Activity record not found"));
    }

    private void validateActivity(ActivityLogRequest request) {

        OffsetDateTime startedAt = request.getStartedAt();
        OffsetDateTime endedAt = request.getEndedAt();

        if (startedAt == null || endedAt == null) {
            throw new IllegalArgumentException(
                    "Activity timestamps are required");
        }

        if (!endedAt.isAfter(startedAt)) {
            throw new IllegalArgumentException(
                    "End time must be after start time");
        }

        if (request.getDurationSeconds() == null
                || request.getDurationSeconds() <= 0) {
            throw new IllegalArgumentException(
                    "Activity duration must be positive");
        }

        long elapsedSeconds = Duration.between(
                startedAt,
                endedAt
        ).getSeconds();

        if (request.getDurationSeconds() > elapsedSeconds + 1) {
            throw new IllegalArgumentException(
                    "Activity duration exceeds the recorded time interval");
        }

        String category = normalizeCategory(request.getCategory());
        request.setCategory(category);
    }

    private String normalizeCategory(String category) {

        if (category == null || category.isBlank()) {
            return "Neutral";
        }

        String normalized = category.trim();

        if (!ALLOWED_CATEGORIES.contains(normalized)) {
            throw new IllegalArgumentException(
                    "Invalid activity category: " + normalized);
        }

        return normalized;
    }

    private ActivityLog createActivity(
            User user,
            ActivityLogRequest request) {

        ActivityLog activityLog = new ActivityLog();

        activityLog.setUser(user);
        activityLog.setAppName(request.getAppName().trim());
        activityLog.setWindowTitle(request.getWindowTitle().trim());
        activityLog.setProcessId(request.getProcessId());
        activityLog.setStartedAt(request.getStartedAt());
        activityLog.setEndedAt(request.getEndedAt());
        activityLog.setDurationSeconds(request.getDurationSeconds());
        activityLog.setCategory(request.getCategory());

        return activityLog;
    }
}