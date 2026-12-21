
package com.studypartner.service.impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.HexFormat;

import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.studypartner.entity.ActivityDevice;
import com.studypartner.repository.ActivityDeviceRepository;
import com.studypartner.service.ActivityDeviceTokenService;

@Service
public class ActivityDeviceTokenServiceImpl
        implements ActivityDeviceTokenService {

    private final ActivityDeviceRepository deviceRepository;

    public ActivityDeviceTokenServiceImpl(
            ActivityDeviceRepository deviceRepository) {
        this.deviceRepository = deviceRepository;
    }

    @Override
    @Transactional
    public ActivityDevice validateDeviceToken(String token) {

        if (token == null || token.isBlank()) {
            throw new BadCredentialsException(
                    "Device token is required");
        }

        String tokenHash = hash(token);

        ActivityDevice device = deviceRepository
                .findByTokenHashAndRevokedAtIsNull(tokenHash)
                .orElseThrow(() ->
                        new BadCredentialsException(
                                "Invalid or revoked device token"));

        OffsetDateTime now = OffsetDateTime.now();

        // The live heartbeat authenticates every few seconds: only touch
        // the database when the stored value is getting old.
        if (device.getLastSeenAt() != null
                && device.getLastSeenAt().isAfter(now.minusSeconds(30))) {
            return device;
        }

        device.setLastSeenAt(now);

        return deviceRepository.save(device);
    }

    private String hash(String value) {

        try {
            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            byte[] hashed = digest.digest(
                    value.getBytes(StandardCharsets.UTF_8)
            );

            return HexFormat.of().formatHex(hashed);

        } catch (Exception exception) {

            throw new IllegalStateException(
                    "Unable to validate device token",
                    exception
            );
        }
    }
}
