
package com.studypartner.service.impl;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.SubjectRequest;
import com.studypartner.dto.response.SubjectResponse;
import com.studypartner.entity.Subject;
import com.studypartner.entity.User;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.SubjectService;

@Service
@Transactional
public class SubjectServiceImpl implements SubjectService {

    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;

    public SubjectServiceImpl(SubjectRepository subjectRepository,
                              UserRepository userRepository) {
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
    }

    @Override
    public SubjectResponse createSubject(String email, SubjectRequest request) {

        User user = findUser(email);
        String name = request.getName().trim();

        if (subjectRepository.existsByUser_IdAndNameIgnoreCase(user.getId(), name)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Subject already exists"
            );
        }

        Subject subject = new Subject();
        subject.setName(name);
        subject.setDescription(request.getDescription());
        subject.setUser(user);

        return convertToResponse(subjectRepository.save(subject));
    }

    @Override
    @Transactional(readOnly = true)
    public List<SubjectResponse> getAllSubjects(String email) {

        User user = findUser(email);

        return subjectRepository
                .findAllByUser_IdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::convertToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SubjectResponse getSubjectById(String email, Long id) {

        User user = findUser(email);

        Subject subject = findSubject(id, user.getId());

        return convertToResponse(subject);
    }

    @Override
    public SubjectResponse updateSubject(String email, Long id,
                                         SubjectRequest request) {

        User user = findUser(email);
        Subject subject = findSubject(id, user.getId());
        String name = request.getName().trim();

        if (subjectRepository.existsByUser_IdAndNameIgnoreCaseAndIdNot(
                user.getId(), name, id)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Subject already exists"
            );
        }

        subject.setName(name);
        subject.setDescription(request.getDescription());

        return convertToResponse(subjectRepository.save(subject));
    }

    @Override
    public void deleteSubject(String email, Long id) {

        User user = findUser(email);
        Subject subject = findSubject(id, user.getId());

        subjectRepository.delete(subject);
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"
                ));
    }

    private Subject findSubject(Long id, Long userId) {
        return subjectRepository.findByIdAndUser_Id(id, userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Subject not found"
                ));
    }

    private SubjectResponse convertToResponse(Subject subject) {
        return new SubjectResponse(
                subject.getId(),
                subject.getName(),
                subject.getDescription(),
                subject.getCreatedAt(),
                subject.getUpdatedAt()
        );
    }
}
