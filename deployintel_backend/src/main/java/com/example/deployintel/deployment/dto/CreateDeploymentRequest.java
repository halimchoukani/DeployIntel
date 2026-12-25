package com.example.deployintel.deployment.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CreateDeploymentRequest(
        @NotNull(message = "Project ID is required")
        UUID projectId,

        @NotNull(message = "Source version ID is required")
        UUID sourceVersionId,

        @NotNull(message = "Target version ID is required")
        UUID targetVersionId,

        String environment
) {
}
