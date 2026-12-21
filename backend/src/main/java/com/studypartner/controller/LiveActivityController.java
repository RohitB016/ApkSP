package com.studypartner.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.studypartner.dto.request.LiveHeartbeatRequest;
import com.studypartner.dto.response.LiveStatusResponse;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.User;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.LiveActivityService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/live")
public class LiveActivityController {

    private final LiveActivityService liveActivityService;
    private final UserRepository userRepository;

    public LiveActivityController(
            LiveActivityService liveActivityService,
            UserRepository userRepository) {
        this.liveActivityService = liveActivityService;
        this.userRepository = userRepository;
    }

    /** Called by the desktop tracker every few seconds (device token). */
    @PostMapping("/heartbeat")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void heartbeat(
            Authentication authentication,
            @Valid @RequestBody LiveHeartbeatRequest request) {

        if (authentication == null
                || !(authentication.getPrincipal()
                        instanceof ActivityDevice device)) {

            throw new AccessDeniedException(
                    "Device authentication is required");
        }

        liveActivityService.heartbeat(
                device.getUser().getId(),
                device.getId(),
                device.getDeviceName(),
                request
        );
    }

    /** Called by the dashboard (login token). */
    @GetMapping("/current")
    public LiveStatusResponse current(Authentication authentication) {
        User user = userRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "User not found"));

        return liveActivityService.current(user.getId());
    }
}
