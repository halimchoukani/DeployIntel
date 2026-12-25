package com.example.deployintel.deployment.repository;

import com.example.deployintel.deployment.entity.VersionDiff;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface VersionDiffRepository extends JpaRepository<VersionDiff, UUID> {
    Optional<VersionDiff> findFirstByDeploymentIdOrderByCreatedAtDesc(UUID deploymentId);
}
