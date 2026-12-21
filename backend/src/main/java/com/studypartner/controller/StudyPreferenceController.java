
package com.studypartner.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.StudyPreferenceRequest;
import com.studypartner.dto.response.StudyPreferenceResponse;
import com.studypartner.entity.StudyPreference;
import com.studypartner.service.StudyPreferenceService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/preferences")
public class StudyPreferenceController {

    private final StudyPreferenceService preferenceService;

    public StudyPreferenceController(
            StudyPreferenceService preferenceService) {
        this.preferenceService = preferenceService;
    }

    @GetMapping
    public ResponseEntity<StudyPreferenceResponse> getPreferences(
            Authentication authentication) {

        StudyPreference preference = preferenceService.getPreferences(
                authentication.getName()
        );

        return ResponseEntity.ok(convertToResponse(preference));
    }

    @PutMapping("/daily-goal")
    public ResponseEntity<StudyPreferenceResponse> updateDailyGoal(
            Authentication authentication,
            @Valid @RequestBody StudyPreferenceRequest request) {

        StudyPreference preference = preferenceService.updateDailyGoal(
                authentication.getName(),
                request.getDailyGoalMinutes()
        );

        return ResponseEntity.ok(convertToResponse(preference));
    }

    private StudyPreferenceResponse convertToResponse(
            StudyPreference preference) {

        return new StudyPreferenceResponse(
                preference.getDailyGoalMinutes(),
                preference.getCreatedAt(),
                preference.getUpdatedAt()
        );
    }
}
