
package com.studypartner.service;

import com.studypartner.dto.request.RegisterRequest;
import com.studypartner.dto.response.RegisterResponse;

public interface UserService {

    RegisterResponse register(RegisterRequest request);
}
