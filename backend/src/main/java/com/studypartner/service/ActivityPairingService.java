
package com.studypartner.service;

import com.studypartner.dto.response.ActivityPairingResponse;

public interface ActivityPairingService {

    ActivityPairingResponse generatePairingCode(
            String email,
            String deviceName
    );

    String redeemPairingCode(String code);
}
