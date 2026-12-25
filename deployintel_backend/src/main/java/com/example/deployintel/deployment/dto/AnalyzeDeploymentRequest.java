package com.example.deployintel.deployment.dto;

import java.math.BigDecimal;
import java.util.List;

public record AnalyzeDeploymentRequest(
        Integer failedTests,
        Integer totalTests,
        Integer criticalSecurityFindings,
        Integer highSecurityFindings,
        Integer mediumSecurityFindings,
        BigDecimal performanceChangePercent,
        List<String> changedFiles,
        List<String> changedModules
) {
}
