
package com.studypartner.service;

import java.util.List;

import com.studypartner.dto.request.SubjectRequest;
import com.studypartner.dto.response.SubjectResponse;

public interface SubjectService {

    SubjectResponse createSubject(String email, SubjectRequest request);

    List<SubjectResponse> getAllSubjects(String email);

    SubjectResponse getSubjectById(String email, Long id);

    SubjectResponse updateSubject(String email, Long id, SubjectRequest request);

    void deleteSubject(String email, Long id);
}
