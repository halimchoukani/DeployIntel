package com.example.deployintel.deployment.dto;

import com.example.deployintel.deployment.entity.DeploymentDecision;

import java.time.OffsetDateTime;
import java.util.UUID;

public record AnalystReviewResponse(
        UUID id,
        UUID deploymentId,
        UUID analystId,
        String analystEmail,
        String analystRole,
        DeploymentDecision aiDecision,
        DeploymentDecision analystDecision,
        String reason,
        boolean override,
        OffsetDateTime createdAt
) {
}
