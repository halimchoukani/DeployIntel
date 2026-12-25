package com.example.deployintel.deployment.dto;

import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.gate.entity.RiskLevel;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public record DeploymentRiskResponse(
        UUID deploymentId,
        BigDecimal securityRisk,
        BigDecimal testRisk,
        BigDecimal performanceRisk,
        BigDecimal regressionRisk,
        BigDecimal finalScore,
        RiskLevel riskLevel,
        DeploymentDecision suggestedDecision,
        String reason,
        String ruleVersion,
        double securityWeight,
        double testWeight,
        double performanceWeight,
        double regressionWeight,
        List<String> sensitiveModules,
        boolean criticalSecurityFinding,
        OffsetDateTime calculatedAt
) {
}
