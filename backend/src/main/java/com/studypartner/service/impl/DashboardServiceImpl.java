
package com.studypartner.service.impl;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.response.DailyStudyStatsResponse;
import com.studypartner.dto.response.DashboardSummaryResponse;
import com.studypartner.dto.response.RecentSessionResponse;
import com.studypartner.dto.response.SubjectStudyStatsResponse;
import com.studypartner.entity.SessionStatus;
import com.studypartner.entity.StudySession;
import com.studypartner.entity.User;
import com.studypartner.repository.StudySessionRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.DashboardService;

@Service
@Transactional(readOnly = true)
public class DashboardServiceImpl implements DashboardService {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private final StudySessionRepository sessionRepository;
    private final UserRepository userRepository;

    public DashboardServiceImpl(
            StudySessionRepository sessionRepository,
            UserRepository userRepository) {

        this.sessionRepository = sessionRepository;
        this.userRepository = userRepository;
    }

    @Override
    public DashboardSummaryResponse getDashboardSummary(String email) {

        User user = findUser(email);

        LocalDate today = LocalDate.now(APP_ZONE);
        LocalDate weekStart = today.with(
                TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)
        );

        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime tomorrowStart = today.plusDays(1).atStartOfDay();

        LocalDateTime weekStartTime = weekStart.atStartOfDay();
        LocalDateTime weekEndTime = weekStart.plusDays(7).atStartOfDay();

        Long todaySeconds = sessionRepository.getTotalStudySeconds(
                user.getId(),
                SessionStatus.COMPLETED,
                todayStart,
                tomorrowStart
        );

        Long weekSeconds = sessionRepository.getTotalStudySeconds(
                user.getId(),
                SessionStatus.COMPLETED,
                weekStartTime,
                weekEndTime
        );

        Long todaySessions = sessionRepository.countCompletedSessions(
                user.getId(),
                SessionStatus.COMPLETED,
                todayStart,
                tomorrowStart
        );

        Long weekSessions = sessionRepository.countCompletedSessions(
                user.getId(),
                SessionStatus.COMPLETED,
                weekStartTime,
                weekEndTime
        );

        return new DashboardSummaryResponse(
                todaySeconds,
                weekSeconds,
                todaySessions,
                weekSessions
        );
    }

    @Override
    public List<SubjectStudyStatsResponse> getSubjectStudyStats(
            String email) {

        User user = findUser(email);

        return sessionRepository.getSubjectStudyStats(
                user.getId(),
                SessionStatus.COMPLETED
        );
    }

    @Override
    public List<DailyStudyStatsResponse> getWeeklyStudyStats(
            String email) {

        User user = findUser(email);

        LocalDate today = LocalDate.now(APP_ZONE);

        LocalDate weekStart = today.with(
                TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)
        );

        LocalDateTime start = weekStart.atStartOfDay();
        LocalDateTime end = weekStart.plusDays(7).atStartOfDay();

        List<StudySession> sessions =
                sessionRepository
                        .findAllByUser_IdAndStatusAndEndedAtGreaterThanEqualAndEndedAtLessThanOrderByEndedAtAsc(
                                user.getId(),
                                SessionStatus.COMPLETED,
                                start,
                                end
                        );

        Map<LocalDate, Long> dailySeconds = new HashMap<>();
        Map<LocalDate, Long> dailySessions = new HashMap<>();

        for (StudySession session : sessions) {

            LocalDate sessionDate = session.getEndedAt().toLocalDate();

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

        List<DailyStudyStatsResponse> result = new ArrayList<>();

        for (int i = 0; i < 7; i++) {

            LocalDate date = weekStart.plusDays(i);

            result.add(new DailyStudyStatsResponse(
                    date,
                    dailySeconds.getOrDefault(date, 0L),
                    dailySessions.getOrDefault(date, 0L)
            ));
        }

        return result;
    }

    @Override
    public List<RecentSessionResponse> getRecentSessions(String email) {

        User user = findUser(email);

        return sessionRepository
                .findTop10ByUser_IdOrderByStartedAtDesc(user.getId())
                .stream()
                .map(this::convertToRecentSession)
                .toList();
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private RecentSessionResponse convertToRecentSession(
            StudySession session) {

        long duration = session.getDurationSeconds();

        if (session.getStatus() != SessionStatus.COMPLETED) {

            LocalDateTime effectiveEnd =
                    session.getStatus() == SessionStatus.PAUSED
                            ? session.getPausedAt()
                            : LocalDateTime.now(APP_ZONE);

            long elapsed = Duration.between(
                    session.getStartedAt(),
                    effectiveEnd
            ).getSeconds();

            duration = Math.max(
                    0L,
                    elapsed - session.getTotalPausedSeconds()
            );
        }

        return new RecentSessionResponse(
                session.getId(),
                session.getSubject().getId(),
                session.getSubject().getName(),
                session.getStartedAt(),
                session.getEndedAt(),
                duration,
                session.getStatus()
        );
    }
}
