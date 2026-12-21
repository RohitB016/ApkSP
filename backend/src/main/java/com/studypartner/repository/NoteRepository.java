
package com.studypartner.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.studypartner.entity.Note;

public interface NoteRepository extends JpaRepository<Note, Long> {

    List<Note> findAllByUser_IdAndSubject_IdOrderByUpdatedAtDesc(
            Long userId,
            Long subjectId
    );

    Optional<Note> findByIdAndUser_Id(Long id, Long userId);

    List<Note> findAllByUser_IdOrderByUpdatedAtDesc(Long userId);

    List<Note> findByUser_IdAndTitleContainingIgnoreCaseOrUser_IdAndContentContainingIgnoreCase(
            Long userId,
            String title,
            Long secondUserId,
            String content
    );

    Optional<Note> findFirstByUser_IdAndSubject_IdAndTitle(
            Long userId,
            Long subjectId,
            String title
    );

    Optional<Note> findFirstByUser_IdAndSubject_IdAndTitleAndAiGeneratedTrue(
            Long userId,
            Long subjectId,
            String title
    );

    @Modifying
    @Transactional
    @Query("update Note n set n.content = :content, n.updatedAt = :now where n.id = :id")
    int updateContent(
            @Param("id") Long id,
            @Param("content") String content,
            @Param("now") LocalDateTime now
    );
}
