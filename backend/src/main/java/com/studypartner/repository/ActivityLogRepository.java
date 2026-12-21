package com.studypartner.repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.ActivityLog;

public interface ActivityLogRepository
        extends JpaRepository<ActivityLog, Long> {

    @EntityGraph(attributePaths = {"subject", "suggestedSubject"})
    List<ActivityLog> findByUser_EmailOrderByStartedAtDesc(String email);

    @EntityGraph(attributePaths = {"subject", "suggestedSubject"})
    List<ActivityLog> findByUser_EmailAndStartedAtLessThanAndEndedAtGreaterThanOrderByStartedAtAsc(
            String email,
            OffsetDateTime end,
            OffsetDateTime start
    );

    List<ActivityLog> findByUser_EmailAndStartedAtBetweenOrderByStartedAtDesc(
            String email,
            OffsetDateTime start,
            OffsetDateTime end
    );

    Optional<ActivityLog> findByDevice_IdAndSourceRecordId(
            Long deviceId,
            Long sourceRecordId
    );

    @EntityGraph(attributePaths = {"subject", "suggestedSubject"})
    Optional<ActivityLog> findByIdAndUser_Email(
            Long id,
            String email
    );

    @EntityGraph(attributePaths = {"user", "subject", "suggestedSubject"})
    List<ActivityLog> findByNotesProcessedIsNullAndStartedAtAfterAndCategoryNotOrderByStartedAtAsc(
            OffsetDateTime since,
            String category
    );

    @Modifying
    @Transactional
    @Query("update ActivityLog a set a.notesProcessed = true where a.id in :ids")
    int markNotesProcessed(@Param("ids") List<Long> ids);
}
