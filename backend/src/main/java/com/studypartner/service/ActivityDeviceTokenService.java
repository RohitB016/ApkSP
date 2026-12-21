
package com.studypartner.service;

import com.studypartner.entity.ActivityDevice;

public interface ActivityDeviceTokenService {

    ActivityDevice validateDeviceToken(String token);
}
