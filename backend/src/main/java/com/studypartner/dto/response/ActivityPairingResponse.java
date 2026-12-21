
package com.studypartner.dto.response;

import java.time.OffsetDateTime;

public class ActivityPairingResponse {

    private final String pairingCode;
    private final OffsetDateTime expiresAt;

    public ActivityPairingResponse(
            String pairingCode,
            OffsetDateTime expiresAt) {

        this.pairingCode = pairingCode;
        this.expiresAt = expiresAt;
    }

    public String getPairingCode() {
        return pairingCode;
    }

    public OffsetDateTime getExpiresAt() {
        return expiresAt;
    }
}
