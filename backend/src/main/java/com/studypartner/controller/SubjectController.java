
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
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.SubjectRequest;
import com.studypartner.dto.response.SubjectResponse;
import com.studypartner.service.SubjectService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/subjects")
public class SubjectController {

    private final SubjectService subjectService;

    public SubjectController(SubjectService subjectService) {
        this.subjectService = subjectService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SubjectResponse createSubject(
            Authentication authentication,
            @Valid @RequestBody SubjectRequest request) {

        return subjectService.createSubject(
                authentication.getName(), request
        );
    }

    @GetMapping
    public List<SubjectResponse> getAllSubjects(
            Authentication authentication) {

        return subjectService.getAllSubjects(authentication.getName());
    }

    @GetMapping("/{id}")
    public SubjectResponse getSubjectById(
            Authentication authentication,
            @PathVariable Long id) {

        return subjectService.getSubjectById(
                authentication.getName(), id
        );
    }

    @PutMapping("/{id}")
    public SubjectResponse updateSubject(
            Authentication authentication,
            @PathVariable Long id,
            @Valid @RequestBody SubjectRequest request) {

        return subjectService.updateSubject(
                authentication.getName(), id, request
        );
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSubject(
            Authentication authentication,
            @PathVariable Long id) {

        subjectService.deleteSubject(authentication.getName(), id);
    }
}
