
package com.studypartner.service;

import java.time.LocalDate;

import com.studypartner.dto.response.ActivityAnalyticsResponse;

public interface ActivityAnalyticsService {

    ActivityAnalyticsResponse getAnalytics(
            String email,
            LocalDate startDate,
            LocalDate endDate
    );
}
