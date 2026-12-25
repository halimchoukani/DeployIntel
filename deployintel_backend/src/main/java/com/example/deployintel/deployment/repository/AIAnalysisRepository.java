package com.example.deployintel.deployment.repository;

import com.example.deployintel.deployment.entity.AIAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AIAnalysisRepository extends JpaRepository<AIAnalysis, UUID> {
    Optional<AIAnalysis> findFirstByDeploymentIdOrderByCreatedAtDesc(UUID deploymentId);
    List<AIAnalysis> findByDeploymentIdOrderByCreatedAtDesc(UUID deploymentId);
    List<AIAnalysis> findTop50ByOrderByCreatedAtDesc();
}
