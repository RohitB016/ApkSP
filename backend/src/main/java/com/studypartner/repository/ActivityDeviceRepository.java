
package com.studypartner.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.studypartner.entity.ActivityDevice;

import jakarta.persistence.LockModeType;

public interface ActivityDeviceRepository
        extends JpaRepository<ActivityDevice, Long> {

    Optional<ActivityDevice> findByTokenHash(String tokenHash);

    Optional<ActivityDevice> findByTokenHashAndRevokedAtIsNull(
            String tokenHash
    );

    List<ActivityDevice> findByUser_EmailAndRevokedAtIsNullOrderByCreatedAtDesc(
            String email
    );

    boolean existsByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT d
            FROM ActivityDevice d
            WHERE d.id = :deviceId
              AND d.revokedAt IS NULL
            """)
    Optional<ActivityDevice> findActiveDeviceByIdForUpdate(
            @Param("deviceId") Long deviceId
    );
}
