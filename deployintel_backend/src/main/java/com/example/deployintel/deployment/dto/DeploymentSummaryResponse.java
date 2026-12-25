package com.example.deployintel.deployment.dto;

import com.example.deployintel.deployment.entity.Deployment;
import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.gate.entity.RiskLevel;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

public record DeploymentSummaryResponse(
        UUID id,
        UUID projectId,
        String projectName,
        UUID sourceVersionId,
        String sourceVersionNumber,
        String sourceCommitSha,
        UUID targetVersionId,
        String targetVersionNumber,
        String targetCommitSha,
        String environment,
        String status,
        DeploymentDecision decision,
        BigDecimal riskScore,
        RiskLevel riskLevel,
        String decisionReason,
        String branch,
        String createdByEmail,
        String reviewedByEmail,
        OffsetDateTime createdAt,
        OffsetDateTime startedAt,
        OffsetDateTime completedAt
) {
    public static DeploymentSummaryResponse from(Deployment d) {
        String sourceNum = d.getSourceVersion() != null ? d.getSourceVersion().getVersionNumber() : null;
        String sourceSha = d.getSourceVersion() != null ? d.getSourceVersion().getCommitSha() : null;
        String targetNum = d.getTargetVersion() != null ? d.getTargetVersion().getVersionNumber() : d.getVersion();
        String targetSha = d.getTargetVersion() != null ? d.getTargetVersion().getCommitSha() : d.getCommitSha();
        return new DeploymentSummaryResponse(
                d.getId(),
                d.getProject().getId(),
                d.getProject().getName(),
                d.getSourceVersion() != null ? d.getSourceVersion().getId() : null,
                sourceNum,
                sourceSha,
                d.getTargetVersion() != null ? d.getTargetVersion().getId() : null,
                targetNum,
                targetSha,
                d.getEnvironment(),
                d.getStatus(),
                d.getDecision(),
                d.getRiskScore(),
                d.getRiskLevel(),
                d.getDecisionReason(),
                d.getBranch(),
                d.getCreatedBy() != null ? d.getCreatedBy().getEmail() : null,
                d.getReviewedBy() != null ? d.getReviewedBy().getEmail() : null,
                d.getCreatedAt(),
                d.getStartedAt(),
                d.getCompletedAt()
        );
    }
}
