
package com.studypartner.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.Subject;

public interface SubjectRepository extends JpaRepository<Subject, Long> {

    List<Subject> findAllByUser_IdOrderByCreatedAtDesc(Long userId);

    Optional<Subject> findByIdAndUser_Id(Long id, Long userId);

    boolean existsByUser_IdAndNameIgnoreCase(Long userId, String name);

    boolean existsByUser_IdAndNameIgnoreCaseAndIdNot(
            Long userId,
            String name,
            Long id
    );
}
