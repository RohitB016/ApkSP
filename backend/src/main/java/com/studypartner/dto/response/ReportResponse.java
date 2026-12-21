
package com.studypartner.dto.response;

import java.util.List;

public class ReportResponse {

    private Long totalStudySeconds;
    private Long completedSessions;
    private Long averageDailySeconds;
    private String mostStudiedSubject;
    private List<DailyStudyStatsResponse> dailyStats;
    private List<SubjectStudyStatsResponse> subjectStats;

    public ReportResponse(
            Long totalStudySeconds,
            Long completedSessions,
            Long averageDailySeconds,
            String mostStudiedSubject,
            List<DailyStudyStatsResponse> dailyStats,
            List<SubjectStudyStatsResponse> subjectStats) {

        this.totalStudySeconds = totalStudySeconds;
        this.completedSessions = completedSessions;
        this.averageDailySeconds = averageDailySeconds;
        this.mostStudiedSubject = mostStudiedSubject;
        this.dailyStats = dailyStats;
        this.subjectStats = subjectStats;
    }

    public Long getTotalStudySeconds() {
        return totalStudySeconds;
    }

    public Long getCompletedSessions() {
        return completedSessions;
    }

    public Long getAverageDailySeconds() {
        return averageDailySeconds;
    }

    public String getMostStudiedSubject() {
        return mostStudiedSubject;
    }

    public List<DailyStudyStatsResponse> getDailyStats() {
        return dailyStats;
    }

    public List<SubjectStudyStatsResponse> getSubjectStats() {
        return subjectStats;
    }
}

