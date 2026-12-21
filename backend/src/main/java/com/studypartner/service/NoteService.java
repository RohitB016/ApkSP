
package com.studypartner.service;

import java.util.List;

import com.studypartner.dto.request.NoteRequest;
import com.studypartner.dto.response.NoteResponse;

public interface NoteService {

    NoteResponse createNote(
            String email,
            Long subjectId,
            NoteRequest request
    );

    List<NoteResponse> getNotesBySubject(
            String email,
            Long subjectId
    );

    List<NoteResponse> getAllNotes(String email);

    NoteResponse getNoteById(String email, Long noteId);

    NoteResponse updateNote(
            String email,
            Long noteId,
            NoteRequest request
    );

    void deleteNote(String email, Long noteId);

    List<NoteResponse> searchNotes(String email, String keyword);
}
