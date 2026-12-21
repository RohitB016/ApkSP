
package com.studypartner.service.impl;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.StudySessionRequest;
import com.studypartner.dto.response.StudySessionResponse;
import com.studypartner.entity.SessionStatus;
import com.studypartner.entity.StudySession;
import com.studypartner.entity.Subject;
import com.studypartner.entity.User;
import com.studypartner.repository.StudySessionRepository;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.StudySessionService;

@Service
@Transactional
public class StudySessionServiceImpl implements StudySessionService {

    private final StudySessionRepository sessionRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;

    private static final List<SessionStatus> ACTIVE_STATUSES =
            List.of(SessionStatus.RUNNING, SessionStatus.PAUSED);

    public StudySessionServiceImpl(
            StudySessionRepository sessionRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository) {

        this.sessionRepository = sessionRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
    }

    @Override
    public StudySessionResponse startSession(
            String email,
            StudySessionRequest request) {

        User user = findUser(email);

        if (sessionRepository.existsByUser_IdAndStatusIn(
                user.getId(), ACTIVE_STATUSES)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An active study session already exists"
            );
        }

        Subject subject = subjectRepository.findByIdAndUser_Id(
                request.getSubjectId(), user.getId()
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Subject not found"
        ));

        StudySession session = new StudySession();

        session.setUser(user);
        session.setSubject(subject);
        session.setStartedAt(LocalDateTime.now());
        session.setStatus(SessionStatus.RUNNING);
        session.setTotalPausedSeconds(0L);
        session.setDurationSeconds(0L);

        return convertToResponse(sessionRepository.save(session));
    }

    @Override
    public StudySessionResponse pauseSession(
            String email, Long sessionId) {

        User user = findUser(email);
        StudySession session = findSession(sessionId, user.getId());

        if (session.getStatus() != SessionStatus.RUNNING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only running sessions can be paused"
            );
        }

        session.setPausedAt(LocalDateTime.now());
        session.setStatus(SessionStatus.PAUSED);

        return convertToResponse(sessionRepository.save(session));
    }

    @Override
    public StudySessionResponse resumeSession(
            String email, Long sessionId) {

        User user = findUser(email);
        StudySession session = findSession(sessionId, user.getId());

        if (session.getStatus() != SessionStatus.PAUSED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Only paused sessions can be resumed"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        long pausedDuration = Duration.between(
                session.getPausedAt(), now
        ).getSeconds();

        session.setTotalPausedSeconds(
                session.getTotalPausedSeconds() + pausedDuration
        );

        session.setPausedAt(null);
        session.setStatus(SessionStatus.RUNNING);

        return convertToResponse(sessionRepository.save(session));
    }

    @Override
    public StudySessionResponse stopSession(
            String email, Long sessionId) {

        User user = findUser(email);
        StudySession session = findSession(sessionId, user.getId());

        if (session.getStatus() == SessionStatus.COMPLETED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Session is already completed"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        long totalPaused = session.getTotalPausedSeconds();

        if (session.getStatus() == SessionStatus.PAUSED) {

            long currentPause = Duration.between(
                    session.getPausedAt(), now
            ).getSeconds();

            totalPaused += currentPause;

            session.setTotalPausedSeconds(totalPaused);
        }

        long elapsed = Duration.between(
                session.getStartedAt(), now
        ).getSeconds();

        long studyDuration = Math.max(0L, elapsed - totalPaused);

        session.setDurationSeconds(studyDuration);
        session.setEndedAt(now);
        session.setStatus(SessionStatus.COMPLETED);

        return convertToResponse(sessionRepository.save(session));
    }

    @Override
    @Transactional(readOnly = true)
    public StudySessionResponse getActiveSession(String email) {

        User user = findUser(email);

        StudySession session = sessionRepository
                .findFirstByUser_IdAndStatusInOrderByStartedAtDesc(
                        user.getId(), ACTIVE_STATUSES
                )
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No active study session found"
                ));

        return convertToResponse(session);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StudySessionResponse> getSessionHistory(String email) {

        User user = findUser(email);

        return sessionRepository
                .findAllByUser_IdOrderByStartedAtDesc(user.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    private User findUser(String email) {

        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User not found"
                ));
    }

    private StudySession findSession(Long sessionId, Long userId) {

        return sessionRepository.findByIdAndUser_Id(
                sessionId, userId
        ).orElseThrow(() -> new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Study session not found"
        ));
    }

    private StudySessionResponse convertToResponse(
            StudySession session) {

        long duration = session.getDurationSeconds();

        if (session.getStatus() != SessionStatus.COMPLETED) {

            LocalDateTime effectiveEnd =
                    session.getStatus() == SessionStatus.PAUSED
                            ? session.getPausedAt()
                            : LocalDateTime.now();

            long elapsed = Duration.between(
                    session.getStartedAt(), effectiveEnd
            ).getSeconds();

            duration = Math.max(
                    0L,
                    elapsed - session.getTotalPausedSeconds()
            );
        }

        return new StudySessionResponse(
                session.getId(),
                session.getSubject().getId(),
                session.getSubject().getName(),
                session.getStartedAt(),
                session.getPausedAt(),
                session.getEndedAt(),
                duration,
                session.getStatus()
        );
    }
}
