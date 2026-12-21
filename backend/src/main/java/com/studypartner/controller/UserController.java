
package com.studypartner.controller;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.studypartner.dto.response.UserProfileResponse;
import com.studypartner.service.UserProfileService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserProfileService userProfileService;

    public UserController(UserProfileService userProfileService) {
        this.userProfileService = userProfileService;
    }

    @GetMapping("/me")
    public UserProfileResponse getCurrentUser(Authentication authentication) {

        String email = authentication.getName();

        return userProfileService.getUserProfile(email);
    }

    @PutMapping("/me")
    public UserProfileResponse updateCurrentUser(
            Authentication authentication,
            @RequestBody UpdateProfileRequest request
    ) {

        String currentEmail = authentication.getName();

        return userProfileService.updateUserProfile(
                currentEmail,
                request.getFullName(),
                request.getEmail()
        );
    }

    public static class UpdateProfileRequest {

        private String fullName;
        private String email;

        public String getFullName() {
            return fullName;
        }

        public void setFullName(String fullName) {
            this.fullName = fullName;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }
    }
}
