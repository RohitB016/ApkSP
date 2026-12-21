
package com.studypartner.service.impl;

import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.response.ActivityAnalyticsResponse;
import com.studypartner.entity.ActivityLog;
import com.studypartner.entity.Subject;
import com.studypartner.repository.ActivityLogRepository;
import com.studypartner.service.ActivityAnalyticsService;

@Service
@Transactional(readOnly = true)
public class ActivityAnalyticsServiceImpl implements ActivityAnalyticsService {

    private static final ZoneId APP_ZONE = ZoneId.of("Asia/Kolkata");

    private static final String STUDY = "Study";
    private static final String DISTRACTION = "Distraction";
    private static final String NEUTRAL = "Neutral";

    private final ActivityLogRepository activityLogRepository;

    public ActivityAnalyticsServiceImpl(
            ActivityLogRepository activityLogRepository) {
        this.activityLogRepository = activityLogRepository;
    }

    @Override
    public ActivityAnalyticsResponse getAnalytics(
            String email,
            LocalDate startDate,
            LocalDate endDate) {

        validateDates(startDate, endDate);

        OffsetDateTime rangeStart = startDate
                .atStartOfDay(APP_ZONE)
                .toOffsetDateTime();

        OffsetDateTime rangeEnd = endDate
                .plusDays(1)
                .atStartOfDay(APP_ZONE)
                .toOffsetDateTime();

        List<ActivityLog> activities = activityLogRepository
                .findByUser_EmailAndStartedAtLessThanAndEndedAtGreaterThanOrderByStartedAtAsc(
                        email,
                        rangeEnd,
                        rangeStart
                );

        Map<LocalDate, CategoryTotals> dailyTotals = new TreeMap<>();
        Map<Long, SubjectTotal> subjectTotals = new LinkedHashMap<>();
        Map<String, ApplicationTotal> applicationTotals =
                new LinkedHashMap<>();

        long totalStudySeconds = 0L;
        long totalDistractionSeconds = 0L;
        long totalNeutralSeconds = 0L;
        long unassignedStudySeconds = 0L;

        for (ActivityLog activity : activities) {

            OffsetDateTime clippedStart = activity.getStartedAt()
                    .isBefore(rangeStart)
                    ? rangeStart
                    : activity.getStartedAt();

            OffsetDateTime clippedEnd = activity.getEndedAt()
                    .isAfter(rangeEnd)
                    ? rangeEnd
                    : activity.getEndedAt();

            if (!clippedEnd.isAfter(clippedStart)) {
                continue;
            }

            String category = normalizeCategory(activity.getCategory());
            String appName = activity.getAppName();

            long activitySeconds = Duration.between(
                    clippedStart,
                    clippedEnd
            ).getSeconds();

            ApplicationTotal appTotal = applicationTotals.computeIfAbsent(
                    appName,
                    key -> new ApplicationTotal()
            );

            appTotal.totalSeconds += activitySeconds;

            switch (category) {
                case STUDY -> {
                    totalStudySeconds += activitySeconds;
                    appTotal.studySeconds += activitySeconds;

                    Subject subject = activity.getSubject();

                    if (subject == null) {
                        unassignedStudySeconds += activitySeconds;
                    } else {
                        Long subjectId = subject.getId();

                        SubjectTotal subjectTotal =
                                subjectTotals.computeIfAbsent(
                                        subjectId,
                                        key -> new SubjectTotal(
                                                subjectId,
                                                subject.getName()
                                        )
                                );

                        subjectTotal.studySeconds += activitySeconds;
                    }
                }
                case DISTRACTION -> {
                    totalDistractionSeconds += activitySeconds;
                    appTotal.distractionSeconds += activitySeconds;
                }
                default -> {
                    totalNeutralSeconds += activitySeconds;
                    appTotal.neutralSeconds += activitySeconds;
                }
            }
            addDailyTotals(
                    dailyTotals,
                    clippedStart,
                    clippedEnd,
                    category
            );
        }
        long totalTrackedSeconds =
                totalStudySeconds
                + totalDistractionSeconds
                + totalNeutralSeconds;
        List<ActivityAnalyticsResponse.DailyStats> dailyStats =
                buildDailyStats(startDate, endDate, dailyTotals);
        List<ActivityAnalyticsResponse.SubjectStats> subjectStats =
                buildSubjectStats(subjectTotals);

        List<ActivityAnalyticsResponse.ApplicationStats> applicationStats =
                buildApplicationStats(applicationTotals);

        return new ActivityAnalyticsResponse(
                totalTrackedSeconds,
                totalStudySeconds,
                totalDistractionSeconds,
                totalNeutralSeconds,
                unassignedStudySeconds,
                dailyStats,
                subjectStats,
                applicationStats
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
        if (Duration.between(
                startDate.atStartOfDay(),
                endDate.plusDays(1).atStartOfDay()
        ).toDays() > 366) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Date range cannot exceed 366 calendar days"
            );
        }
    }
    private String normalizeCategory(String category) {
        if (STUDY.equals(category)) {
            return STUDY;
        }
        if (DISTRACTION.equals(category)) {
            return DISTRACTION;
        }
        return NEUTRAL;
    }

    private void addDailyTotals(
            Map<LocalDate, CategoryTotals> dailyTotals,
            OffsetDateTime activityStart,
            OffsetDateTime activityEnd,
            String category) {

        LocalDate currentDate = activityStart
                .atZoneSameInstant(APP_ZONE)
                .toLocalDate();

        while (true) {

            OffsetDateTime dayStart = currentDate
                    .atStartOfDay(APP_ZONE)
                    .toOffsetDateTime();

            OffsetDateTime dayEnd = currentDate
                    .plusDays(1)
                    .atStartOfDay(APP_ZONE)
                    .toOffsetDateTime();

            OffsetDateTime overlapStart = activityStart.isAfter(dayStart)
                    ? activityStart
                    : dayStart;

            OffsetDateTime overlapEnd = activityEnd.isBefore(dayEnd)
                    ? activityEnd
                    : dayEnd;

            if (overlapEnd.isAfter(overlapStart)) {

                long seconds = Duration.between(
                        overlapStart,
                        overlapEnd
                ).getSeconds();

                CategoryTotals totals = dailyTotals.computeIfAbsent(
                        currentDate,
                        key -> new CategoryTotals()
                );

                switch (category) {
                    case STUDY -> totals.studySeconds += seconds;
                    case DISTRACTION ->
                            totals.distractionSeconds += seconds;
                    default -> totals.neutralSeconds += seconds;
                }
            }

            if (!activityEnd.isAfter(dayEnd)) {
                break;
            }

            currentDate = currentDate.plusDays(1);
        }
    }

    private List<ActivityAnalyticsResponse.DailyStats> buildDailyStats(
            LocalDate startDate,
            LocalDate endDate,
            Map<LocalDate, CategoryTotals> dailyTotals) {

        List<ActivityAnalyticsResponse.DailyStats> result =
                new ArrayList<>();

        LocalDate currentDate = startDate;

        while (!currentDate.isAfter(endDate)) {

            CategoryTotals totals = dailyTotals.getOrDefault(
                    currentDate,
                    new CategoryTotals()
            );

            result.add(new ActivityAnalyticsResponse.DailyStats(
                    currentDate,
                    totals.studySeconds,
                    totals.distractionSeconds,
                    totals.neutralSeconds
            ));

            currentDate = currentDate.plusDays(1);
        }

        return result;
    }

    private List<ActivityAnalyticsResponse.SubjectStats> buildSubjectStats(
            Map<Long, SubjectTotal> subjectTotals) {

        return subjectTotals.values()
                .stream()
                .sorted(Comparator.comparingLong(
                        (SubjectTotal item) -> item.studySeconds
                ).reversed())
                .map(item -> new ActivityAnalyticsResponse.SubjectStats(
                        item.subjectId,
                        item.subjectName,
                        item.studySeconds
                ))
                .toList();
    }

    private List<ActivityAnalyticsResponse.ApplicationStats>
            buildApplicationStats(
                    Map<String, ApplicationTotal> applicationTotals) {

        return applicationTotals.entrySet()
                .stream()
                .sorted(Comparator.comparingLong(
                        (Map.Entry<String, ApplicationTotal> entry) ->
                                entry.getValue().totalSeconds
                ).reversed())
                .map(entry -> {

                    ApplicationTotal total = entry.getValue();

                    return new ActivityAnalyticsResponse.ApplicationStats(
                            entry.getKey(),
                            total.totalSeconds,
                            total.studySeconds,
                            total.distractionSeconds,
                            total.neutralSeconds
                    );
                })
                .toList();
    }

    private static class CategoryTotals {
        private long studySeconds;
        private long distractionSeconds;
        private long neutralSeconds;
    }

    private static class SubjectTotal {
        private final Long subjectId;
        private final String subjectName;
        private long studySeconds;

        private SubjectTotal(Long subjectId, String subjectName) {
            this.subjectId = subjectId;
            this.subjectName = subjectName;
        }
    }

    private static class ApplicationTotal {
        private long totalSeconds;
        private long studySeconds;
        private long distractionSeconds;
        private long neutralSeconds;
    }
}
