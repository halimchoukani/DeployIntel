package com.example.deployintel.deployment.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record AIAnalysisResponse(
        UUID id,
        UUID deploymentId,
        String modelName,
        String promptVersion,
        String summary,
        List<ProblemItem> problems,
        List<String> possibleCauses,
        List<String> recommendations,
        BigDecimal confidence,
        Long processingTimeMs,
        OffsetDateTime createdAt
) {
    public record ProblemItem(String title, String severity, String detail) {}
}
