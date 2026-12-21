package com.studypartner.entity;

import java.time.OffsetDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(
    name = "activity_logs",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_activity_device_source",
            columnNames = {"device_id", "source_record_id"}
        )
    }
)
public class ActivityLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id")
    private ActivityDevice device;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "suggested_subject_id")
    private Subject suggestedSubject;

    @Column(name = "suggestion_score")
    private Integer suggestionScore;

    @Column(name = "suggestion_status", nullable = false, length = 20)
    private String suggestionStatus = "PENDING";

    @Column(name = "source_record_id")
    private Long sourceRecordId;

    @Column(nullable = false, length = 150)
    private String appName;

    @Column(nullable = false, length = 1000)
    private String windowTitle;

    @Column(nullable = false)
    private Long processId;

    @Column(nullable = false)
    private OffsetDateTime startedAt;

    @Column(nullable = false)
    private OffsetDateTime endedAt;

    @Column(nullable = false)
    private Long durationSeconds;

    @Column(nullable = false, length = 20)
    private String category = "Neutral";

    @Column(name = "notes_processed")
    private Boolean notesProcessed;

    public ActivityLog() {
    }

    public Long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public ActivityDevice getDevice() {
        return device;
    }

    public void setDevice(ActivityDevice device) {
        this.device = device;
    }

    public Subject getSubject() {
        return subject;
    }

    public void setSubject(Subject subject) {
        this.subject = subject;
    }

    public Subject getSuggestedSubject() {
        return suggestedSubject;
    }

    public void setSuggestedSubject(Subject suggestedSubject) {
        this.suggestedSubject = suggestedSubject;
    }

    public Integer getSuggestionScore() {
        return suggestionScore;
    }

    public void setSuggestionScore(Integer suggestionScore) {
        this.suggestionScore = suggestionScore;
    }

    public String getSuggestionStatus() {
        return suggestionStatus;
    }

    public void setSuggestionStatus(String suggestionStatus) {
        this.suggestionStatus = suggestionStatus;
    }

    public Long getSourceRecordId() {
        return sourceRecordId;
    }

    public void setSourceRecordId(Long sourceRecordId) {
        this.sourceRecordId = sourceRecordId;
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

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public Boolean getNotesProcessed() {
        return notesProcessed;
    }

    public void setNotesProcessed(Boolean notesProcessed) {
        this.notesProcessed = notesProcessed;
    }
}
