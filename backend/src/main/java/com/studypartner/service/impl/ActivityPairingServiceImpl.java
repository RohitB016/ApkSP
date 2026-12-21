
package com.studypartner.service.impl;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.HexFormat;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.studypartner.dto.response.ActivityPairingResponse;
import com.studypartner.entity.ActivityDevice;
import com.studypartner.entity.ActivityPairingCode;
import com.studypartner.entity.User;
import com.studypartner.repository.ActivityDeviceRepository;
import com.studypartner.repository.ActivityPairingCodeRepository;
import com.studypartner.repository.UserRepository;
import com.studypartner.service.ActivityPairingService;

@Service
public class ActivityPairingServiceImpl
        implements ActivityPairingService {

    private static final int CODE_LIFETIME_MINUTES = 5;

    private final ActivityPairingCodeRepository pairingRepository;
    private final ActivityDeviceRepository deviceRepository;
    private final UserRepository userRepository;

    private final SecureRandom secureRandom = new SecureRandom();

    public ActivityPairingServiceImpl(
            ActivityPairingCodeRepository pairingRepository,
            ActivityDeviceRepository deviceRepository,
            UserRepository userRepository) {

        this.pairingRepository = pairingRepository;
        this.deviceRepository = deviceRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public ActivityPairingResponse generatePairingCode(
            String email,
            String deviceName) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));

        if (deviceName == null
                || deviceName.isBlank()
                || deviceName.length() > 100) {

            throw new IllegalArgumentException(
                    "Device name must contain 1 to 100 characters");
        }

        byte[] randomBytes = new byte[6];
        secureRandom.nextBytes(randomBytes);

        String code = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);

        ActivityPairingCode pairingCode =
                new ActivityPairingCode();

        pairingCode.setUser(user);
        pairingCode.setCodeHash(hash(code));
        pairingCode.setDeviceName(deviceName.trim());
        pairingCode.setExpiresAt(
                OffsetDateTime.now().plusMinutes(
                        CODE_LIFETIME_MINUTES
                )
        );

        pairingRepository.save(pairingCode);

        return new ActivityPairingResponse(
                code,
                pairingCode.getExpiresAt()
        );
    }

    @Override
    @Transactional
    public String redeemPairingCode(String code) {

        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException(
                    "Pairing code is required");
        }

        ActivityPairingCode pairingCode =
                pairingRepository.findByCodeHashForUpdate(
                        hash(code.trim())
                ).orElseThrow(() ->
                        new IllegalArgumentException(
                                "Invalid pairing code"));

        OffsetDateTime now = OffsetDateTime.now();

        if (pairingCode.getUsedAt() != null) {
            throw new IllegalArgumentException(
                    "Pairing code has already been used");
        }

        if (!pairingCode.getExpiresAt().isAfter(now)) {
            throw new IllegalArgumentException(
                    "Pairing code has expired");
        }

        String deviceToken = generateDeviceToken();

        ActivityDevice device = new ActivityDevice();

        device.setUser(pairingCode.getUser());
        device.setDeviceName(pairingCode.getDeviceName());
        device.setTokenHash(hash(deviceToken));
        device.setLastSeenAt(now);

        deviceRepository.save(device);

        pairingCode.setUsedAt(now);

        return deviceToken;
    }

    private String generateDeviceToken() {

        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);

        return Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(randomBytes);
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
                    "Unable to hash security token",
                    exception
            );
        }
    }
}
