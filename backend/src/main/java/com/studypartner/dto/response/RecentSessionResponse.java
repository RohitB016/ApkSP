
package com.studypartner.dto.response;

import java.time.LocalDateTime;

import com.studypartner.entity.SessionStatus;

public class RecentSessionResponse {

    private Long sessionId;
    private Long subjectId;
    private String subjectName;
    private LocalDateTime startedAt;
    private LocalDateTime endedAt;
    private Long durationSeconds;
    private SessionStatus status;

    public RecentSessionResponse(
            Long sessionId,
            Long subjectId,
            String subjectName,
            LocalDateTime startedAt,
            LocalDateTime endedAt,
            Long durationSeconds,
            SessionStatus status) {

        this.sessionId = sessionId;
        this.subjectId = subjectId;
        this.subjectName = subjectName;
        this.startedAt = startedAt;
        this.endedAt = endedAt;
        this.durationSeconds = durationSeconds;
        this.status = status;
    }

    public Long getSessionId() {
        return sessionId;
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
