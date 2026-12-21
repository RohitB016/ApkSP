
package com.studypartner.service;

import java.util.List;

import com.studypartner.dto.response.DailyStudyStatsResponse;
import com.studypartner.dto.response.DashboardSummaryResponse;
import com.studypartner.dto.response.RecentSessionResponse;
import com.studypartner.dto.response.SubjectStudyStatsResponse;

public interface DashboardService {

    DashboardSummaryResponse getDashboardSummary(String email);

    List<SubjectStudyStatsResponse> getSubjectStudyStats(String email);

    List<DailyStudyStatsResponse> getWeeklyStudyStats(String email);

    List<RecentSessionResponse> getRecentSessions(String email);
}
