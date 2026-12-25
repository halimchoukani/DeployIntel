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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DeploymentRiskEngineServiceTest {

    @Mock
    private RiskAssessmentRepository riskAssessmentRepository;

    @Mock
    private RiskRuleRepository riskRuleRepository;

    @InjectMocks
    private DeploymentRiskEngineService service;

    private Deployment deployment;

    @BeforeEach
    void setUp() {
        deployment = Deployment.builder()
                .id(UUID.randomUUID())
                .version("1.1.2")
                .build();
        when(riskRuleRepository.findByEnabledTrue()).thenReturn(List.of());
        when(riskAssessmentRepository.save(any(RiskAssessment.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void lowRiskDemoScenario_allowsDeployment() {
        // Spec §28: clean tests, 0 security findings, +5% perf, no sensitive modules
        DeploymentRiskEngineService.RiskEvidence evidence = new DeploymentRiskEngineService.RiskEvidence(
                196, 0, 0, 0, 0, 5.0, List.of(), 2
        );

        DeploymentRiskResponse res = service.evaluateAndPersist(deployment, evidence);

        assertEquals(RiskLevel.LOW, res.riskLevel());
        assertEquals(DeploymentDecision.ALLOW, res.suggestedDecision());
        assertTrue(res.finalScore().doubleValue() <= 30.0);
        assertEquals(0.35, res.securityWeight());
        assertEquals(0.30, res.testWeight());
        assertEquals(0.20, res.performanceWeight());
        assertEquals(0.15, res.regressionWeight());
    }

    @Test
    void criticalSecurityFinding_alwaysBlocksDeployment_BR03() {
        // Even with perfect tests & performance, 1 CRITICAL finding triggers BLOCK
        DeploymentRiskEngineService.RiskEvidence evidence = new DeploymentRiskEngineService.RiskEvidence(
                100, 0, 1, 0, 0, 0.0, List.of(), 1
        );

        DeploymentRiskResponse res = service.evaluateAndPersist(deployment, evidence);

        assertEquals(RiskLevel.CRITICAL, res.riskLevel());
        assertEquals(DeploymentDecision.BLOCK, res.suggestedDecision());
        assertTrue(res.criticalSecurityFinding());
        assertTrue(res.reason().contains("BR03"));
    }

    @Test
    void highRiskDemoScenario_blocksDeployment() {
        // Spec §27: failing integration tests, high security finding, +35% perf, authentication modified
        DeploymentRiskEngineService.RiskEvidence evidence = new DeploymentRiskEngineService.RiskEvidence(
                196, 4, 0, 1, 0, 35.0, List.of("authentication", "payment"), 5
        );

        DeploymentRiskResponse res = service.evaluateAndPersist(deployment, evidence);

        assertTrue(res.finalScore().doubleValue() >= 31.0);
        assertNotEquals(DeploymentDecision.ALLOW, res.suggestedDecision());
        assertEquals(2, res.sensitiveModules().size());
    }

    @Test
    void customConfiguredWeights_areRespected_BR12() {
        when(riskRuleRepository.findByEnabledTrue()).thenReturn(List.of(
                RiskRule.builder().name("Spec Factor: Security Risk Weight").category(RuleCategory.SECURITY).weight(BigDecimal.valueOf(50)).enabled(true).version("spec-1.0").build(),
                RiskRule.builder().name("Spec Factor: Test Risk Weight").category(RuleCategory.TEST).weight(BigDecimal.valueOf(20)).enabled(true).version("spec-1.0").build(),
                RiskRule.builder().name("Spec Factor: Performance Risk Weight").category(RuleCategory.PERFORMANCE).weight(BigDecimal.valueOf(20)).enabled(true).version("spec-1.0").build(),
                RiskRule.builder().name("Spec Factor: Regression Risk Weight").category(RuleCategory.REGRESSION).weight(BigDecimal.valueOf(10)).enabled(true).version("spec-1.0").build()
        ));

        DeploymentRiskEngineService.RiskEvidence evidence = new DeploymentRiskEngineService.RiskEvidence(
                100, 0, 0, 1, 0, 0.0, List.of(), 0
        );
        DeploymentRiskResponse res = service.evaluateAndPersist(deployment, evidence);

        assertEquals(0.50, res.securityWeight(), 0.001);
        assertEquals(0.20, res.testWeight(), 0.001);
        assertEquals(0.20, res.performanceWeight(), 0.001);
        assertEquals(0.10, res.regressionWeight(), 0.001);
    }
}
