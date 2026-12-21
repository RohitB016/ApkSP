
package com.studypartner.service.impl;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.response.DailyStudyStatsResponse;
import com.studypartner.dto.response.ReportResponse;
import com.studypartner.dto.response.SubjectStudyStatsResponse;
import com.studypartner.entity.SessionStatus;
import com.studypartner.entity.StudySession;
import com.studypartner.entity.User;
import com.studypartner.repository.StudySessionRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.ReportService;

@Service
@Transactional(readOnly = true)
public class ReportServiceImpl implements ReportService {

    private static final ZoneId APP_ZONE =
            ZoneId.of("Asia/Kolkata");

    private final StudySessionRepository sessionRepository;
    private final UserRepository userRepository;

    public ReportServiceImpl(
            StudySessionRepository sessionRepository,
            UserRepository userRepository) {

        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Override
    public ReportResponse getReport(
            String email,
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.plusDays(1).atStartOfDay();

        Long totalStudySeconds =
                sessionRepository.getTotalStudySeconds(
                        user.getId(),
                        SessionStatus.COMPLETED,
                        start,
                        end
                );

        Long completedSessions =
                sessionRepository.countCompletedSessions(
                        user.getId(),
                        SessionStatus.COMPLETED,
                        start,
                        end
                );

        List<SubjectStudyStatsResponse> subjectStats =
                sessionRepository.getSubjectStudyStatsByDateRange(
                        user.getId(),
                        SessionStatus.COMPLETED,
                        start,
                        end
                );

        List<StudySession> sessions =
                sessionRepository
                        .findAllByUser_IdAndStatusAndEndedAtGreaterThanEqualAndEndedAtLessThanOrderByEndedAtAsc(
                                user.getId(),
                                SessionStatus.COMPLETED,
                                start,
                                end
                        );

        List<DailyStudyStatsResponse> dailyStats =
                buildDailyStats(startDate, endDate, sessions);

        long numberOfDays =
                ChronoUnit.DAYS.between(startDate, endDate) + 1;

        Long averageDailySeconds =
                numberOfDays > 0
                        ? totalStudySeconds / numberOfDays
                        : 0L;

        String mostStudiedSubject =
                subjectStats.isEmpty()
                        ? null
                        : subjectStats.get(0).getSubjectName();

        return new ReportResponse(
                totalStudySeconds,
                completedSessions,
                averageDailySeconds,
                mostStudiedSubject,
                dailyStats,
                subjectStats
        );
    }

    private void validateDates(
            LocalDate startDate,
            LocalDate endDate) {

        if (startDate == null || endDate == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Start date and end date are required"
            );
        }

        if (endDate.isBefore(startDate)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "End date cannot be before start date"
            );
        }

        if (ChronoUnit.DAYS.between(startDate, endDate) > 365) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date range cannot exceed 366 calendar days"
            );
        }
    }

    private List<DailyStudyStatsResponse> buildDailyStats(
            LocalDate startDate,
            LocalDate endDate,
            List<StudySession> sessions) {

        Map<LocalDate, Long> dailySeconds = new HashMap<>();
        Map<LocalDate, Long> dailySessions = new HashMap<>();

        for (StudySession session : sessions) {

            LocalDate sessionDate =
                    session.getEndedAt().toLocalDate();

            dailySeconds.merge(
                    sessionDate,
                    session.getDurationSeconds(),
                    Long::sum
            );

            dailySessions.merge(
                    sessionDate,
                    1L,
                    Long::sum
            );
        }

        List<DailyStudyStatsResponse> result =
                new ArrayList<>();

        LocalDate currentDate = startDate;

        while (!currentDate.isAfter(endDate)) {

            result.add(new DailyStudyStatsResponse(
                    currentDate,
                    dailySeconds.getOrDefault(currentDate, 0L),
                    dailySessions.getOrDefault(currentDate, 0L)
            ));

            currentDate = currentDate.plusDays(1);
        }

        return result;
    }
}

