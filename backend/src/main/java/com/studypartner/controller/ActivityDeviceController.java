
package com.studypartner.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.ActivityPairingCodeRequest;
import com.studypartner.dto.request.ActivityPairingRequest;
import com.studypartner.dto.response.ActivityDeviceTokenResponse;
import com.studypartner.dto.response.ActivityPairingResponse;
import com.studypartner.dto.response.SubjectResponse;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.repository.SubjectRepository;
import com.studypartner.service.ActivityPairingService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/activity-devices")
public class ActivityDeviceController {

    private final ActivityPairingService pairingService;
    private final SubjectRepository subjectRepository;

    public ActivityDeviceController(
            ActivityPairingService pairingService,
            SubjectRepository subjectRepository) {
        this.pairingService = pairingService;
        this.subjectRepository = subjectRepository;
    }

    @PostMapping("/pairing-codes")
    public ResponseEntity<ActivityPairingResponse> generatePairingCode(
            Authentication authentication,
            @Valid @RequestBody ActivityPairingRequest request) {

        ActivityPairingResponse response =
                pairingService.generatePairingCode(
                        authentication.getName(),
                        request.getDeviceName()
                );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(response);
    }

    @PostMapping("/pair")
    public ResponseEntity<ActivityDeviceTokenResponse> pairDevice(
            @Valid @RequestBody ActivityPairingCodeRequest request) {

        String deviceToken =
                pairingService.redeemPairingCode(
                        request.getPairingCode()
                );

        ActivityDeviceTokenResponse response =
                new ActivityDeviceTokenResponse(
                        deviceToken,
                        "Device paired successfully"
                );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/subjects")
    @Transactional(readOnly = true)
    public ResponseEntity<List<SubjectResponse>> getDeviceSubjects(
            Authentication authentication) {

        ActivityDevice device =
                (ActivityDevice) authentication.getPrincipal();

        List<SubjectResponse> subjects = subjectRepository
                .findAllByUser_IdOrderByCreatedAtDesc(
                        device.getUser().getId()
                )
                .stream()
                .map(subject -> new SubjectResponse(
                        subject.getId(),
                        subject.getName(),
                        subject.getDescription(),
                        subject.getCreatedAt(),
                        subject.getUpdatedAt()
                ))
                .toList();

        return ResponseEntity.ok(subjects);
    }
}
