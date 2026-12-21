package com.studypartner.dto.request;

import java.time.OffsetDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public class ActivityLogRequest {

    @NotBlank
    @Size(max = 150)
    private String appName;

    @NotBlank
    @Size(max = 1000)
    private String windowTitle;

    @NotNull
    @Positive
    private Long processId;

    @NotNull
    private OffsetDateTime startedAt;

    @NotNull
    private OffsetDateTime endedAt;

    @NotNull
    @Positive
    private Long durationSeconds;

    @Positive
    private Long sourceRecordId;

    @Size(max = 20)
    private String category = "Neutral";

    @Positive
    private Long suggestedSubjectId;

    private Integer suggestionScore;

    public ActivityLogRequest() {
    }

    public String getAppName() {
        return appName;
    }

    public void setAppName(String appName) {
        this.appName = appName;
    }

    public String getWindowTitle() {
        return windowTitle;
    }

    public void setWindowTitle(String windowTitle) {
        this.windowTitle = windowTitle;
    }

    public Long getProcessId() {
        return processId;
    }

    public void setProcessId(Long processId) {
        this.processId = processId;
    }

    public OffsetDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(OffsetDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public OffsetDateTime getEndedAt() {
        return endedAt;
    }

    public void setEndedAt(OffsetDateTime endedAt) {
        this.endedAt = endedAt;
    }

    public Long getDurationSeconds() {
        return durationSeconds;
    }

    public void setDurationSeconds(Long durationSeconds) {
        this.durationSeconds = durationSeconds;
    }

    public Long getSourceRecordId() {
        return sourceRecordId;
    }

    public void setSourceRecordId(Long sourceRecordId) {
        this.sourceRecordId = sourceRecordId;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Long getSuggestedSubjectId() {
        return suggestedSubjectId;
    }

    public void setSuggestedSubjectId(Long suggestedSubjectId) {
        this.suggestedSubjectId = suggestedSubjectId;
    }

    public Integer getSuggestionScore() {
        return suggestionScore;
    }

    public void setSuggestionScore(Integer suggestionScore) {
        this.suggestionScore = suggestionScore;
    }
}
