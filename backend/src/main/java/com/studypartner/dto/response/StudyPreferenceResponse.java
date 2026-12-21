
package com.studypartner.dto.response;

import java.time.LocalDateTime;

public class StudyPreferenceResponse {

    private Integer dailyGoalMinutes;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public StudyPreferenceResponse(
            Integer dailyGoalMinutes,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
        this.dailyGoalMinutes = dailyGoalMinutes;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Integer getDailyGoalMinutes() {
        return dailyGoalMinutes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
