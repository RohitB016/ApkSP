
package com.studypartner.dto.response;

import java.time.LocalDateTime;

import com.studypartner.entity.SessionStatus;

public class StudySessionResponse {

    private Long id;
    private Long subjectId;
    private String subjectName;
    private LocalDateTime startedAt;
    private LocalDateTime pausedAt;
    private LocalDateTime endedAt;
    private Long durationSeconds;
    private SessionStatus status;

    public StudySessionResponse(
            Long id,
            Long subjectId,
            String subjectName,
            LocalDateTime startedAt,
            LocalDateTime pausedAt,
            LocalDateTime endedAt,
            Long durationSeconds,
            SessionStatus status) {

        this.id = id;
        this.subjectId = subjectId;
        this.subjectName = subjectName;
        this.startedAt = startedAt;
        this.pausedAt = pausedAt;
        this.endedAt = endedAt;
        this.durationSeconds = durationSeconds;
        this.status = status;
    }

    public Long getId() {
        return id;
    }

    public Long getSubjectId() {
        return subjectId;
    }

    public String getSubjectName() {
        return subjectName;
    }

    public LocalDateTime getStartedAt() {
        return startedAt;
    }

    public LocalDateTime getPausedAt() {
        return pausedAt;
    }

    public LocalDateTime getEndedAt() {
        return endedAt;
    }

    public Long getDurationSeconds() {
        return durationSeconds;
    }

    public SessionStatus getStatus() {
        return status;
    }
}
