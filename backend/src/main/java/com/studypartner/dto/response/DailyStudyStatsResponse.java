
package com.studypartner.dto.response;

import java.time.LocalDate;

public class DailyStudyStatsResponse {

    private LocalDate studyDate;
    private Long totalStudySeconds;
    private Long completedSessions;

    public DailyStudyStatsResponse(
            LocalDate studyDate,
            Long totalStudySeconds,
            Long completedSessions) {

        this.studyDate = studyDate;
        this.totalStudySeconds = totalStudySeconds;
        this.completedSessions = completedSessions;
    }

    public LocalDate getStudyDate() {
        return studyDate;
    }

    public Long getTotalStudySeconds() {
        return totalStudySeconds;
    }

    public Long getCompletedSessions() {
        return completedSessions;
    }
}
