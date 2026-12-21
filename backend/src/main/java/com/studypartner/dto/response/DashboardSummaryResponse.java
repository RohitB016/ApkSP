
package com.studypartner.dto.response;

public class DashboardSummaryResponse {

    private Long todayStudySeconds;
    private Long weekStudySeconds;
    private Long todayCompletedSessions;
    private Long weekCompletedSessions;

    public DashboardSummaryResponse(
            Long todayStudySeconds,
            Long weekStudySeconds,
            Long todayCompletedSessions,
            Long weekCompletedSessions) {

        this.todayStudySeconds = todayStudySeconds;
        this.weekStudySeconds = weekStudySeconds;
        this.todayCompletedSessions = todayCompletedSessions;
        this.weekCompletedSessions = weekCompletedSessions;
    }

    public Long getTodayStudySeconds() {
        return todayStudySeconds;
    }

    public Long getWeekStudySeconds() {
        return weekStudySeconds;
    }

    public Long getTodayCompletedSessions() {
        return todayCompletedSessions;
    }

    public Long getWeekCompletedSessions() {
        return weekCompletedSessions;
    }
}

