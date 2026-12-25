package com.example.deployintel.deployment.dto;

import java.util.List;
import java.util.UUID;

public record VersionDiffResponse(
        UUID id,
        UUID deploymentId,
        int filesAdded,
        int filesDeleted,
        int filesModified,
        int linesAdded,
        int linesDeleted,
        List<String> changedModules,
        List<String> sensitiveModules,
        List<String> changedFiles,
        String diffSummary
) {
}
