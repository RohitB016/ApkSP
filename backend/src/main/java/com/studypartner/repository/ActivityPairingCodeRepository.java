
package com.studypartner.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.studypartner.entity.ActivityPairingCode;

import jakarta.persistence.LockModeType;

public interface ActivityPairingCodeRepository
        extends JpaRepository<ActivityPairingCode, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM ActivityPairingCode p
            WHERE p.codeHash = :codeHash
            """)
    Optional<ActivityPairingCode> findByCodeHashForUpdate(
            @Param("codeHash") String codeHash
    );
}
