
package com.studypartner.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.NoteRequest;
import com.studypartner.dto.response.NoteResponse;
import com.studypartner.service.NoteService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/notes")
public class NoteController {

    private final NoteService noteService;

    public NoteController(NoteService noteService) {
        this.noteService = noteService;
    }

    @PostMapping("/subject/{subjectId}")
    @ResponseStatus(HttpStatus.CREATED)
    public NoteResponse createNote(
            Authentication authentication,
            @PathVariable Long subjectId,
            @Valid @RequestBody NoteRequest request) {

        return noteService.createNote(
                authentication.getName(), subjectId, request
        );
    }

    @GetMapping("/subject/{subjectId}")
    public List<NoteResponse> getNotesBySubject(
            Authentication authentication,
            @PathVariable Long subjectId) {

        return noteService.getNotesBySubject(
                authentication.getName(), subjectId
        );
    }

    @GetMapping
    public List<NoteResponse> getAllNotes(
            Authentication authentication) {

        return noteService.getAllNotes(authentication.getName());
    }

    @GetMapping("/{noteId}")
    public NoteResponse getNoteById(
            Authentication authentication,
            @PathVariable Long noteId) {

        return noteService.getNoteById(
                authentication.getName(), noteId
        );
    }

    @PutMapping("/{noteId}")
    public NoteResponse updateNote(
            Authentication authentication,
            @PathVariable Long noteId,
            @Valid @RequestBody NoteRequest request) {

        return noteService.updateNote(
                authentication.getName(), noteId, request
        );
    }

    @DeleteMapping("/{noteId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteNote(
            Authentication authentication,
            @PathVariable Long noteId) {

        noteService.deleteNote(authentication.getName(), noteId);
    }

    @GetMapping("/search")
    public List<NoteResponse> searchNotes(
            Authentication authentication,
            @RequestParam String keyword) {

        return noteService.searchNotes(
                authentication.getName(), keyword
        );
    }
}
