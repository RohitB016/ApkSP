package com.studypartner.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.AiEnhanceRequest;
import com.studypartner.dto.request.AiNoteRequest;
import com.studypartner.dto.response.AiNoteResult;
import com.studypartner.dto.response.AiStatusResponse;
import com.studypartner.dto.response.AutoNoteStatusResponse;
import com.studypartner.service.AutoNoteService;
import com.studypartner.service.GeminiService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AutoNoteService autoNoteService;
    private final GeminiService geminiService;

    public AiController(
            AutoNoteService autoNoteService,
            GeminiService geminiService) {
        this.autoNoteService = autoNoteService;
        this.geminiService = geminiService;
    }

    @GetMapping("/status")
    public AiStatusResponse status() {
        return new AiStatusResponse(
                geminiService.isConfigured(),
                geminiService.getModel(),
                autoNoteService.isEnabled()
        );
    }

    @GetMapping("/auto-status")
    public AutoNoteStatusResponse autoStatus(
            Authentication authentication) {

        return autoNoteService.status(authentication.getName());
    }

    /** Analyse what the student has been doing and write notes now. */
    @PostMapping("/notes/auto")
    public AiNoteResult generateFromActivity(
            Authentication authentication) {

        try {
            return autoNoteService.generateForUser(
                    authentication.getName());
        } catch (GeminiService.GeminiException exception) {
            throw translate(exception);
        }
    }

    /** Write notes about a topic the student typed. */
    @PostMapping("/notes/topic")
    public AiNoteResult generateFromTopic(
            Authentication authentication,
            @Valid @RequestBody AiNoteRequest request) {

        try {
            return autoNoteService.generateFromTopic(
                    authentication.getName(), request);
        } catch (GeminiService.GeminiException exception) {
            throw translate(exception);
        }
    }

    /** Append an AI-written section (summary, quiz, ...) to a note. */
    @PostMapping("/notes/{noteId}/enhance")
    public AiNoteResult enhance(
            Authentication authentication,
            @PathVariable Long noteId,
            @Valid @RequestBody AiEnhanceRequest request) {

        try {
            return autoNoteService.enhanceNote(
                    authentication.getName(),
                    noteId,
                    request.getInstruction());
        } catch (GeminiService.GeminiException exception) {
            throw translate(exception);
        }
    }

    // Never forward Google's 401/403 to the browser: the web app would
    // treat it as an expired login and sign the user out.
    private ResponseStatusException translate(
            GeminiService.GeminiException exception) {

        HttpStatus status = switch (exception.getKind()) {
            case NOT_CONFIGURED -> HttpStatus.SERVICE_UNAVAILABLE;
            case RATE_LIMIT -> HttpStatus.TOO_MANY_REQUESTS;
            default -> HttpStatus.BAD_GATEWAY;
        };

        return new ResponseStatusException(status, exception.getMessage());
    }
}
