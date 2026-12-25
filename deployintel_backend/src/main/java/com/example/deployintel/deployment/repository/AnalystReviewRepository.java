package com.example.deployintel.deployment.repository;

import com.example.deployintel.deployment.entity.AnalystReview;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AnalystReviewRepository extends JpaRepository<AnalystReview, UUID> {
    List<AnalystReview> findByDeploymentIdOrderByCreatedAtDesc(UUID deploymentId);
    long countByOverrideTrue();
}
