
package com.studypartner.service;

import com.studypartner.dto.response.UserProfileResponse;

public interface UserProfileService {

    UserProfileResponse getUserProfile(String email);

    UserProfileResponse updateUserProfile(
            String currentEmail,
            String fullName,
            String newEmail
    );
}
