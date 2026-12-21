
package com.studypartner.service;

import java.time.LocalDate;

import com.studypartner.dto.response.ReportResponse;

public interface ReportService {

    ReportResponse getReport(
            String email,
            LocalDate startDate,
            LocalDate endDate
    );
}
