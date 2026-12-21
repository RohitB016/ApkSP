
package com.studypartner.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ActivityPairingCodeRequest {

    @NotBlank(message = "Pairing code is required")
    @Size(max = 100, message = "Invalid pairing code")
    private String pairingCode;

    public ActivityPairingCodeRequest() {
    }

    public String getPairingCode() {
        return pairingCode;
    }

    public void setPairingCode(String pairingCode) {
        this.pairingCode = pairingCode;
    }
}
