
package com.studypartner.service.impl;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.NoteRequest;
import com.studypartner.dto.response.NoteResponse;
import com.studypartner.entity.Note;
import com.studypartner.entity.Subject;
import com.studypartner.entity.User;
import com.studypartner.repository.NoteRepository;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.NoteService;

@Service
@Transactional
public class NoteServiceImpl implements NoteService {

    private final NoteRepository noteRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;

    public NoteServiceImpl(
            NoteRepository noteRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository) {

        this.noteRepository = noteRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
    }

    @Override
    public NoteResponse createNote(
            String email,
            Long subjectId,
            NoteRequest request) {

        User user = findUser(email);
        Subject subject = findSubject(subjectId, user.getId());

        Note note = new Note();
        note.setTitle(request.getTitle().trim());
        note.setContent(request.getContent());
        note.setUser(user);
        note.setSubject(subject);

        return convertToResponse(noteRepository.save(note));
    }

    @Override
    @Transactional(readOnly = true)
    public List<NoteResponse> getNotesBySubject(
            String email, Long subjectId) {

        User user = findUser(email);
        findSubject(subjectId, user.getId());

        return noteRepository
                .findAllByUser_IdAndSubject_IdOrderByUpdatedAtDesc(
                        user.getId(), subjectId
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<NoteResponse> getAllNotes(String email) {

        User user = findUser(email);

        return noteRepository
                .findAllByUser_IdOrderByUpdatedAtDesc(user.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public NoteResponse getNoteById(String email, Long noteId) {

        User user = findUser(email);
        Note note = findNote(noteId, user.getId());

        return convertToResponse(note);
    }

    @Override
    public NoteResponse updateNote(
            String email,
            Long noteId,
            NoteRequest request) {

        User user = findUser(email);
        Note note = findNote(noteId, user.getId());

        note.setTitle(request.getTitle().trim());
        note.setContent(request.getContent());

        return convertToResponse(noteRepository.save(note));
    }

    @Override
    public void deleteNote(String email, Long noteId) {

        User user = findUser(email);
        Note note = findNote(noteId, user.getId());

        noteRepository.delete(note);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NoteResponse> searchNotes(
            String email, String keyword) {

        User user = findUser(email);

        if (keyword == null || keyword.isBlank()) {
            return getAllNotes(email);
        }

        String searchTerm = keyword.trim();

        return noteRepository
                .findByUser_IdAndTitleContainingIgnoreCaseOrUser_IdAndContentContainingIgnoreCase(
                        user.getId(),
                        searchTerm,
                        user.getId(),
                        searchTerm
                )
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));
    }

    private Subject findSubject(Long subjectId, Long userId) {

        return subjectRepository.findByIdAndUser_Id(
                subjectId, userId
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Subject not found"
        ));
    }

    private Note findNote(Long noteId, Long userId) {

        return noteRepository.findByIdAndUser_Id(
                noteId, userId
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND, "Note not found"
        ));
    }

    private NoteResponse convertToResponse(Note note) {

        return new NoteResponse(
                note.getId(),
                note.getSubject().getId(),
                note.getSubject().getName(),
                note.getTitle(),
                note.getContent(),
                note.getCreatedAt(),
                note.getUpdatedAt(),
                Boolean.TRUE.equals(note.getAiGenerated())
        );
    }
}

