package com.example.deployintel.deployment.dto;

import com.example.deployintel.deployment.entity.DeploymentDecision;

public record ReviewDeploymentRequest(
        DeploymentDecision decision,
        String reason
) {
}
