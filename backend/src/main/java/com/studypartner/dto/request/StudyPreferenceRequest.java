
package com.studypartner.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class StudyPreferenceRequest {

    @NotNull(message = "Daily goal is required")
    @Min(value = 15, message = "Daily goal must be at least 15 minutes")
    @Max(value = 1440, message = "Daily goal cannot exceed 1440 minutes")
    private Integer dailyGoalMinutes;

    public StudyPreferenceRequest() {
    }

    public Integer getDailyGoalMinutes() {
        return dailyGoalMinutes;
    }

    public void setDailyGoalMinutes(Integer dailyGoalMinutes) {
        this.dailyGoalMinutes = dailyGoalMinutes;
    }
}
