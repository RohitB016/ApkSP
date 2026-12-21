
package com.studypartner.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.response.ActivityAnalyticsResponse;
import com.studypartner.service.ActivityAnalyticsService;

@RestController
@RequestMapping("/api/activity-logs/analytics")
public class ActivityAnalyticsController {

    private final ActivityAnalyticsService analyticsService;

    public ActivityAnalyticsController(
            ActivityAnalyticsService analyticsService) {
        this.analyticsService = analyticsService;
    }

    @GetMapping
    public ResponseEntity<ActivityAnalyticsResponse> getAnalytics(
            Authentication authentication,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate startDate,
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE)
            LocalDate endDate) {

        return ResponseEntity.ok(
                analyticsService.getAnalytics(
                        authentication.getName(),
                        startDate,
                        endDate
                )
        );
    }
}
