
package com.studypartner.dto.response;

public class ActivityDeviceTokenResponse {

    private final String deviceToken;
    private final String message;

    public ActivityDeviceTokenResponse(
            String deviceToken,
            String message) {

        this.deviceToken = deviceToken;
        this.message = message;
    }

    public String getDeviceToken() {
        return deviceToken;
    }

    public String getMessage() {
        return message;
    }
}
