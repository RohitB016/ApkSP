
package com.studypartner.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.StudySessionRequest;
import com.studypartner.dto.response.StudySessionResponse;
import com.studypartner.service.StudySessionService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/sessions")
public class StudySessionController {

    private final StudySessionService studySessionService;

    public StudySessionController(StudySessionService studySessionService) {
        this.studySessionService = studySessionService;
    }

    @PostMapping("/start")
    @ResponseStatus(HttpStatus.CREATED)
    public StudySessionResponse startSession(
            Authentication authentication,
            @Valid @RequestBody StudySessionRequest request) {

        return studySessionService.startSession(
                authentication.getName(), request
        );
    }

    @PutMapping("/{id}/pause")
    public StudySessionResponse pauseSession(
            Authentication authentication,
            @PathVariable Long id) {

        return studySessionService.pauseSession(
                authentication.getName(), id
        );
    }

    @PutMapping("/{id}/resume")
    public StudySessionResponse resumeSession(
            Authentication authentication,
            @PathVariable Long id) {

        return studySessionService.resumeSession(
                authentication.getName(), id
        );
    }

    @PutMapping("/{id}/stop")
    public StudySessionResponse stopSession(
            Authentication authentication,
            @PathVariable Long id) {

        return studySessionService.stopSession(
                authentication.getName(), id
        );
    }

    @GetMapping("/active")
    public StudySessionResponse getActiveSession(
            Authentication authentication) {

        return studySessionService.getActiveSession(
                authentication.getName()
        );
    }

    @GetMapping("/history")
    public List<StudySessionResponse> getSessionHistory(
            Authentication authentication) {

        return studySessionService.getSessionHistory(
                authentication.getName()
        );
    }
}
