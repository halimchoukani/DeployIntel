package com.example.deployintel.deployment.service;

import com.example.deployintel.deployment.dto.DeploymentRiskResponse;
import com.example.deployintel.deployment.entity.Deployment;
import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.gate.entity.RiskAssessment;
import com.example.deployintel.gate.entity.RiskLevel;
import com.example.deployintel.gate.entity.RiskRule;
import com.example.deployintel.gate.entity.RuleCategory;
import com.example.deployintel.gate.repository.RiskAssessmentRepository;
import com.example.deployintel.gate.repository.RiskRuleRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Deterministic Deployment Risk Engine aligned with Cahier des charges §7.7 & BR03–BR08.
 *
 * <p>Scale: 0–100 where <b>higher = riskier</b>.</p>
 * <ul>
 *   <li>Security Risk:    35% (configurable via {@link RiskRule})</li>
 *   <li>Test Risk:        30% (configurable via {@link RiskRule})</li>
 *   <li>Performance Risk: 20% (configurable via {@link RiskRule})</li>
 *   <li>Regression Risk:  15% (configurable via {@link RiskRule})</li>
 * </ul>
 * <p>Levels: 0–30 LOW, 31–60 MEDIUM, 61–80 HIGH, 81–100 CRITICAL.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DeploymentRiskEngineService {

    public static final double DEFAULT_W_SECURITY = 0.35;
    public static final double DEFAULT_W_TEST = 0.30;
    public static final double DEFAULT_W_PERFORMANCE = 0.20;
    public static final double DEFAULT_W_REGRESSION = 0.15;

    private final RiskAssessmentRepository riskAssessmentRepository;
    private final RiskRuleRepository riskRuleRepository;

    public record RiskEvidence(
            int totalTests,
            int failedTests,
            int criticalFindings,
            int highFindings,
            int mediumFindings,
            double performanceChangePercent,
            List<String> sensitiveModules,
            int modifiedFilesCount
    ) {}

    public record FactorWeights(double security, double test, double performance, double regression) {
        public static FactorWeights defaults() {
            return new FactorWeights(DEFAULT_W_SECURITY, DEFAULT_W_TEST, DEFAULT_W_PERFORMANCE, DEFAULT_W_REGRESSION);
        }
    }

    @Transactional
    public DeploymentRiskResponse evaluateAndPersist(Deployment deployment, RiskEvidence evidence) {
        UUID projectId = deployment.getProject() != null ? deployment.getProject().getId() : null;
        FactorWeights weights = loadConfiguredWeights(projectId);

        double securityRisk = computeSecurityRisk(evidence);
        double testRisk = computeTestRisk(evidence);
        double performanceRisk = computePerformanceRisk(evidence);
        double regressionRisk = computeRegressionRisk(evidence);

        double finalRisk = clamp(
                (securityRisk * weights.security())
                        + (testRisk * weights.test())
                        + (performanceRisk * weights.performance())
                        + (regressionRisk * weights.regression())
        );

        boolean hasCriticalSecurity = evidence.criticalFindings() > 0;
        RiskLevel level = deriveRiskLevel(finalRisk, hasCriticalSecurity);
        DecisionOutcome outcome = decide(finalRisk, level, hasCriticalSecurity, evidence);

        OffsetDateTime now = OffsetDateTime.now();
        RiskAssessment assessment = RiskAssessment.builder()
                .deployment(deployment)
                .securityScore(bd(securityRisk))
                .testScore(bd(testRisk))
                .performanceScore(bd(performanceRisk))
                .regressionScore(bd(regressionRisk))
                .finalScore(bd(finalRisk))
                .riskLevel(level)
                .ruleVersion("spec-1.0")
                .calculatedAt(now)
                .build();
        riskAssessmentRepository.save(assessment);

        log.info(
                "[RiskEngine] deployment={} S={} T={} P={} R={} => score={} level={} decision={}",
                deployment.getId(),
                String.format("%.1f", securityRisk),
                String.format("%.1f", testRisk),
                String.format("%.1f", performanceRisk),
                String.format("%.1f", regressionRisk),
                String.format("%.1f", finalRisk),
                level,
                outcome.decision()
        );

        return new DeploymentRiskResponse(
                deployment.getId(),
                bd(securityRisk),
                bd(testRisk),
                bd(performanceRisk),
                bd(regressionRisk),
                bd(finalRisk),
                level,
                outcome.decision(),
                outcome.reason(),
                "spec-1.0",
                weights.security(),
                weights.test(),
                weights.performance(),
                weights.regression(),
                evidence.sensitiveModules() != null ? evidence.sensitiveModules() : List.of(),
                hasCriticalSecurity,
                now
        );
    }

    public double computeSecurityRisk(RiskEvidence e) {
        double score = (e.criticalFindings() * 85.0)
                + (e.highFindings() * 45.0)
                + (e.mediumFindings() * 15.0);
        return clamp(score);
    }

    public double computeTestRisk(RiskEvidence e) {
        if (e.failedTests() <= 0) return 0.0;
        if (e.totalTests() <= 0) return clamp(e.failedTests() * 25.0);
        double failRate = (double) e.failedTests() / e.totalTests();
        // Combine failure ratio with absolute penalty so even 4/196 failing tests raises meaningful risk
        double score = Math.max(failRate * 100.0 * 4.0, e.failedTests() * 12.0);
        return clamp(score);
    }

    public double computePerformanceRisk(RiskEvidence e) {
        double change = Math.max(0.0, e.performanceChangePercent());
        if (change <= 5.0) return clamp(change * 1.5);
        if (change <= 20.0) return clamp(10.0 + (change - 5.0) * 2.0);
        return clamp(40.0 + (change - 20.0) * 1.8);
    }

    public double computeRegressionRisk(RiskEvidence e) {
        int sensitiveCount = e.sensitiveModules() != null ? e.sensitiveModules().size() : 0;
        double score = (sensitiveCount * 28.0) + Math.min(25.0, e.modifiedFilesCount() * 3.0);
        return clamp(score);
    }

    public RiskLevel deriveRiskLevel(double riskScore, boolean hasCriticalSecurity) {
        if (hasCriticalSecurity || riskScore > 80.0) return RiskLevel.CRITICAL;
        if (riskScore > 60.0) return RiskLevel.HIGH;
        if (riskScore > 30.0) return RiskLevel.MEDIUM;
        return RiskLevel.LOW;
    }

    private DecisionOutcome decide(double score, RiskLevel level, boolean hasCriticalSecurity, RiskEvidence e) {
        if (hasCriticalSecurity) {
            return new DecisionOutcome(
                    DeploymentDecision.BLOCK,
                    "Automatic BLOCK (BR03): " + e.criticalFindings() + " critical security vulnerability finding(s) detected."
            );
        }
        if (level == RiskLevel.CRITICAL || level == RiskLevel.HIGH) {
            return new DecisionOutcome(
                    DeploymentDecision.BLOCK,
                    String.format("Deployment blocked: Risk Score %.1f/100 (%s) exceeds safe threshold.", score, level)
            );
        }
        if (level == RiskLevel.MEDIUM) {
            return new DecisionOutcome(
                    DeploymentDecision.MANUAL_REVIEW,
                    String.format("Manual review required: Risk Score %.1f/100 (%s). Verify findings before release.", score, level)
            );
        }
        return new DecisionOutcome(
                DeploymentDecision.ALLOW,
                String.format("Deployment allowed: Risk Score %.1f/100 (%s) meets all quality & security gates.", score, level)
        );
    }

    public FactorWeights loadConfiguredWeights() {
        return loadConfiguredWeights(null);
    }

    public FactorWeights loadConfiguredWeights(UUID projectId) {
        List<RiskRule> rules = List.of();
        if (projectId != null) {
            rules = riskRuleRepository.findByProjectIdAndEnabledTrue(projectId);
        }
        if (rules.isEmpty()) {
            rules = riskRuleRepository.findByProjectIdIsNullAndEnabledTrue();
        }
        if (rules.isEmpty()) {
            rules = riskRuleRepository.findByEnabledTrue();
        }
        Double sec = null, test = null, perf = null, reg = null;
        for (RiskRule r : rules) {
            if (r.getName() == null || !r.getName().startsWith("Spec Factor:")) continue;
            if (r.getCategory() == RuleCategory.SECURITY) sec = r.getWeight().doubleValue();
            else if (r.getCategory() == RuleCategory.TEST) test = r.getWeight().doubleValue();
            else if (r.getCategory() == RuleCategory.PERFORMANCE) perf = r.getWeight().doubleValue();
            else if (r.getCategory() == RuleCategory.REGRESSION) reg = r.getWeight().doubleValue();
        }
        if (sec == null || test == null || perf == null || reg == null) {
            return FactorWeights.defaults();
        }
        double sum = sec + test + perf + reg;
        if (sum <= 0) return FactorWeights.defaults();
        return new FactorWeights(sec / sum, test / sum, perf / sum, reg / sum);
    }

    private double clamp(double value) {
        return Math.max(0.0, Math.min(100.0, value));
    }

    private BigDecimal bd(double value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    private record DecisionOutcome(DeploymentDecision decision, String reason) {}
}
