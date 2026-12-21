
package com.studypartner.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.studypartner.entity.StudyPreference;

public interface StudyPreferenceRepository
        extends JpaRepository<StudyPreference, Long> {

    Optional<StudyPreference> findByUser_Id(Long userId);
}
