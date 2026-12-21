package com.studypartner.dto.response;

import java.time.OffsetDateTime;

import com.studypartner.entity.ActivityLog;

public class ActivityLogResponse {

    private Long id;
    private String appName;
    private String windowTitle;
    private Long processId;
    private OffsetDateTime startedAt;
    private OffsetDateTime endedAt;
    private Long durationSeconds;
    private String category;
    private Long subjectId;
    private String subjectName;
    private Long suggestedSubjectId;
    private String suggestedSubjectName;
    private Integer suggestionScore;
    private String suggestionStatus;

    public ActivityLogResponse(ActivityLog activity) {
        this.id = activity.getId();
        this.appName = activity.getAppName();
        this.windowTitle = activity.getWindowTitle();
        this.processId = activity.getProcessId();
        this.startedAt = activity.getStartedAt();
        this.endedAt = activity.getEndedAt();
        this.durationSeconds = activity.getDurationSeconds();
        this.category = activity.getCategory();
        this.suggestionScore = activity.getSuggestionScore();
        this.suggestionStatus = activity.getSuggestionStatus();

        if (activity.getSubject() != null) {
            this.subjectId = activity.getSubject().getId();
            this.subjectName = activity.getSubject().getName();
        }

        if (activity.getSuggestedSubject() != null) {
            this.suggestedSubjectId =
                    activity.getSuggestedSubject().getId();
            this.suggestedSubjectName =
                    activity.getSuggestedSubject().getName();
        }
    }

    public Long getId() {
        return id;
    }

    public String getAppName() {
        return appName;
    }

    public String getWindowTitle() {
        return windowTitle;
    }

    public Long getProcessId() {
        return processId;
    }

    public OffsetDateTime getStartedAt() {
        return startedAt;
    }

    public OffsetDateTime getEndedAt() {
        return endedAt;
    }

    public Long getDurationSeconds() {
        return durationSeconds;
    }

    public String getCategory() {
        return category;
    }

    public Long getSubjectId() {
        return subjectId;
    }

    public String getSubjectName() {
        return subjectName;
    }

    public Long getSuggestedSubjectId() {
        return suggestedSubjectId;
    }

    public String getSuggestedSubjectName() {
        return suggestedSubjectName;
    }

    public Integer getSuggestionScore() {
        return suggestionScore;
    }

    public String getSuggestionStatus() {
        return suggestionStatus;
    }
}