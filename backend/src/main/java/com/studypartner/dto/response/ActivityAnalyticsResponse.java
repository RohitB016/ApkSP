
package com.studypartner.dto.response;

import java.time.LocalDate;
import java.util.List;

public class ActivityAnalyticsResponse {

    private Long totalTrackedSeconds;
    private Long studySeconds;
    private Long distractionSeconds;
    private Long neutralSeconds;
    private Long unassignedStudySeconds;

    private List<DailyStats> dailyStats;
    private List<SubjectStats> subjectStats;
    private List<ApplicationStats> applicationStats;

    public ActivityAnalyticsResponse(
            Long totalTrackedSeconds,
            Long studySeconds,
            Long distractionSeconds,
            Long neutralSeconds,
            Long unassignedStudySeconds,
            List<DailyStats> dailyStats,
            List<SubjectStats> subjectStats,
            List<ApplicationStats> applicationStats) {

        this.totalTrackedSeconds = totalTrackedSeconds;
        this.studySeconds = studySeconds;
        this.distractionSeconds = distractionSeconds;
        this.neutralSeconds = neutralSeconds;
        this.unassignedStudySeconds = unassignedStudySeconds;
        this.dailyStats = dailyStats;
        this.subjectStats = subjectStats;
        this.applicationStats = applicationStats;
    }

    public Long getTotalTrackedSeconds() {
        return totalTrackedSeconds;
    }

    public Long getStudySeconds() {
        return studySeconds;
    }

    public Long getDistractionSeconds() {
        return distractionSeconds;
    }

    public Long getNeutralSeconds() {
        return neutralSeconds;
    }

    public Long getUnassignedStudySeconds() {
        return unassignedStudySeconds;
    }

    public List<DailyStats> getDailyStats() {
        return dailyStats;
    }

    public List<SubjectStats> getSubjectStats() {
        return subjectStats;
    }

    public List<ApplicationStats> getApplicationStats() {
        return applicationStats;
    }

    public static class DailyStats {

        private LocalDate date;
        private Long studySeconds;
        private Long distractionSeconds;
        private Long neutralSeconds;

        public DailyStats(
                LocalDate date,
                Long studySeconds,
                Long distractionSeconds,
                Long neutralSeconds) {

            this.date = date;
            this.studySeconds = studySeconds;
            this.distractionSeconds = distractionSeconds;
            this.neutralSeconds = neutralSeconds;
        }

        public LocalDate getDate() {
            return date;
        }

        public Long getStudySeconds() {
            return studySeconds;
        }

        public Long getDistractionSeconds() {
            return distractionSeconds;
        }

        public Long getNeutralSeconds() {
            return neutralSeconds;
        }
    }

    public static class SubjectStats {

        private Long subjectId;
        private String subjectName;
        private Long studySeconds;

        public SubjectStats(
                Long subjectId,
                String subjectName,
                Long studySeconds) {

            this.subjectId = subjectId;
            this.subjectName = subjectName;
            this.studySeconds = studySeconds;
        }

        public Long getSubjectId() {
            return subjectId;
        }

        public String getSubjectName() {
            return subjectName;
        }

        public Long getStudySeconds() {
            return studySeconds;
        }
    }

    public static class ApplicationStats {

        private String appName;
        private Long totalSeconds;
        private Long studySeconds;
        private Long distractionSeconds;
        private Long neutralSeconds;

        public ApplicationStats(
                String appName,
                Long totalSeconds,
                Long studySeconds,
                Long distractionSeconds,
                Long neutralSeconds) {

            this.appName = appName;
            this.totalSeconds = totalSeconds;
            this.studySeconds = studySeconds;
            this.distractionSeconds = distractionSeconds;
            this.neutralSeconds = neutralSeconds;
        }

        public String getAppName() {
            return appName;
        }

        public Long getTotalSeconds() {
            return totalSeconds;
        }

        public Long getStudySeconds() {
            return studySeconds;
        }

        public Long getDistractionSeconds() {
            return distractionSeconds;
        }

        public Long getNeutralSeconds() {
            return neutralSeconds;
        }
    }
}
