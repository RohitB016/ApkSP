
package com.studypartner.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.response.DailyStudyStatsResponse;
import com.studypartner.dto.response.DashboardSummaryResponse;
import com.studypartner.dto.response.RecentSessionResponse;
import com.studypartner.dto.response.SubjectStudyStatsResponse;
import com.studypartner.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<DashboardSummaryResponse> getSummary(
            Authentication authentication) {

        return ResponseEntity.ok(
                dashboardService.getDashboardSummary(
                        authentication.getName()
                )
        );
    }

    @GetMapping("/subjects")
    public ResponseEntity<List<SubjectStudyStatsResponse>> getSubjectStats(
            Authentication authentication) {

        return ResponseEntity.ok(
                dashboardService.getSubjectStudyStats(
                        authentication.getName()
                )
        );
    }

    @GetMapping("/weekly")
    public ResponseEntity<List<DailyStudyStatsResponse>> getWeeklyStats(
            Authentication authentication) {

        return ResponseEntity.ok(
                dashboardService.getWeeklyStudyStats(
                        authentication.getName()
                )
        );
    }

    @GetMapping("/recent-sessions")
    public ResponseEntity<List<RecentSessionResponse>> getRecentSessions(
            Authentication authentication) {

        return ResponseEntity.ok(
                dashboardService.getRecentSessions(
                        authentication.getName()
                )
        );
    }
}
