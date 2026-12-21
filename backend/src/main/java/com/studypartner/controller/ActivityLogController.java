package com.studypartner.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.request.ActivityLogRequest;
import com.studypartner.dto.request.ActivitySubjectAssignmentRequest;
import com.studypartner.dto.response.ActivityLogResponse;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.ActivityLog;
import com.studypartner.service.ActivityLogService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/activity-logs")
public class ActivityLogController {

    private final ActivityLogService activityLogService;

    public ActivityLogController(
            ActivityLogService activityLogService) {
        this.activityLogService = activityLogService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityLogResponse saveActivity(
            Authentication authentication,
            @Valid @RequestBody ActivityLogRequest request) {

        ActivityLog activity = activityLogService.saveActivity(
                authentication.getName(),
                request
        );

        return new ActivityLogResponse(activity);
    }

    @PostMapping("/device")
    @ResponseStatus(HttpStatus.CREATED)
    public ActivityLogResponse saveDeviceActivity(
            Authentication authentication,
            @Valid @RequestBody ActivityLogRequest request) {

        if (authentication == null
                || !authentication.getAuthorities()
                        .stream()
                        .anyMatch(authority ->
                                authority.getAuthority()
                                        .equals("ROLE_DEVICE"))) {

            throw new AccessDeniedException(
                    "Device authentication is required");
        }

        if (!(authentication.getPrincipal()
                instanceof ActivityDevice device)) {

            throw new AccessDeniedException(
                    "Invalid device authentication");
        }

        ActivityLog activity =
                activityLogService.saveDeviceActivity(
                        device,
                        request
                );

        return new ActivityLogResponse(activity);
    }

    @GetMapping
    public List<ActivityLogResponse> getActivities(
            Authentication authentication) {

        return activityLogService
                .getActivities(authentication.getName())
                .stream()
                .map(ActivityLogResponse::new)
                .toList();
    }

    @PutMapping("/{activityId}/subject")
    public ActivityLogResponse assignSubject(
            Authentication authentication,
            @PathVariable Long activityId,
            @RequestBody ActivitySubjectAssignmentRequest request) {

        ActivityLog activity = activityLogService.assignSubject(
                authentication.getName(),
                activityId,
                request.getSubjectId()
        );

        return new ActivityLogResponse(activity);
    }

    @PostMapping("/{activityId}/suggestion/accept")
    public ActivityLogResponse acceptSuggestion(
            Authentication authentication,
            @PathVariable Long activityId) {

        ActivityLog activity = activityLogService.acceptSuggestion(
                authentication.getName(),
                activityId
        );

        return new ActivityLogResponse(activity);
    }

    @PostMapping("/{activityId}/suggestion/reject")
    public ActivityLogResponse rejectSuggestion(
            Authentication authentication,
            @PathVariable Long activityId) {

        ActivityLog activity = activityLogService.rejectSuggestion(
                authentication.getName(),
                activityId
        );

        return new ActivityLogResponse(activity);
    }
}