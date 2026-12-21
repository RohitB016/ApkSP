
package com.studypartner.service;

import java.util.List;

import com.studypartner.dto.request.StudySessionRequest;
import com.studypartner.dto.response.StudySessionResponse;

public interface StudySessionService {

    StudySessionResponse startSession(
            String email,
            StudySessionRequest request
    );

    StudySessionResponse pauseSession(String email, Long sessionId);

    StudySessionResponse resumeSession(String email, Long sessionId);

    StudySessionResponse stopSession(String email, Long sessionId);

    StudySessionResponse getActiveSession(String email);

    List<StudySessionResponse> getSessionHistory(String email);
}
