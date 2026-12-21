
package com.studypartner.dto.response;

public class SubjectStudyStatsResponse {

    private Long subjectId;
    private String subjectName;
    private Long totalStudySeconds;
    private Long completedSessions;

    public SubjectStudyStatsResponse(
            Long subjectId,
            String subjectName,
            Long totalStudySeconds,
            Long completedSessions) {

        this.subjectId = subjectId;
        this.subjectName = subjectName;
        this.totalStudySeconds = totalStudySeconds;
        this.completedSessions = completedSessions;
    }

    public Long getSubjectId() {
        return subjectId;
    }

    public String getSubjectName() {
        return subjectName;
    }

    public Long getTotalStudySeconds() {
        return totalStudySeconds;
    }

    public Long getCompletedSessions() {
        return completedSessions;
    }
}
