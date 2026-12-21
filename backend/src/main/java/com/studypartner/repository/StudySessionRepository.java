
package com.studypartner.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.studypartner.dto.response.SubjectStudyStatsResponse;
import com.studypartner.entity.SessionStatus;
import com.studypartner.entity.StudySession;

public interface StudySessionRepository
        extends JpaRepository<StudySession, Long> {

    boolean existsByUser_IdAndStatusIn(
            Long userId,
            List<SessionStatus> statuses
    );

    Optional<StudySession> findFirstByUser_IdAndStatusInOrderByStartedAtDesc(
            Long userId,
            List<SessionStatus> statuses
    );

    Optional<StudySession> findByIdAndUser_Id(
            Long id,
            Long userId
    );

    List<StudySession> findAllByUser_IdOrderByStartedAtDesc(
            Long userId
    );

    @Query("""
            SELECT COALESCE(SUM(s.durationSeconds), 0)
            FROM StudySession s
            WHERE s.user.id = :userId
            AND s.status = :status
            AND s.endedAt >= :start
            AND s.endedAt < :end
            """)
    Long getTotalStudySeconds(
            @Param("userId") Long userId,
            @Param("status") SessionStatus status,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("""
            SELECT COUNT(s)
            FROM StudySession s
            WHERE s.user.id = :userId
            AND s.status = :status
            AND s.endedAt >= :start
            AND s.endedAt < :end
            """)
    Long countCompletedSessions(
            @Param("userId") Long userId,
            @Param("status") SessionStatus status,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    @Query("""
            SELECT new com.studypartner.dto.response.SubjectStudyStatsResponse(
                s.subject.id,
                s.subject.name,
                SUM(s.durationSeconds),
                COUNT(s)
            )
            FROM StudySession s
            WHERE s.user.id = :userId
            AND s.status = :status
            GROUP BY s.subject.id, s.subject.name
            ORDER BY SUM(s.durationSeconds) DESC
            """)
    List<SubjectStudyStatsResponse> getSubjectStudyStats(
            @Param("userId") Long userId,
            @Param("status") SessionStatus status
    );

    @Query("""
            SELECT new com.studypartner.dto.response.SubjectStudyStatsResponse(
                s.subject.id,
                s.subject.name,
                SUM(s.durationSeconds),
                COUNT(s)
            )
            FROM StudySession s
            WHERE s.user.id = :userId
            AND s.status = :status
            AND s.endedAt >= :start
            AND s.endedAt < :end
            GROUP BY s.subject.id, s.subject.name
            ORDER BY SUM(s.durationSeconds) DESC
            """)
    List<SubjectStudyStatsResponse> getSubjectStudyStatsByDateRange(
            @Param("userId") Long userId,
            @Param("status") SessionStatus status,
            @Param("start") LocalDateTime start,
            @Param("end") LocalDateTime end
    );

    List<StudySession>
    findAllByUser_IdAndStatusAndEndedAtGreaterThanEqualAndEndedAtLessThanOrderByEndedAtAsc(
            Long userId,
            SessionStatus status,
            LocalDateTime start,
            LocalDateTime end
    );

    List<StudySession> findTop10ByUser_IdOrderByStartedAtDesc(
            Long userId
    );
}
