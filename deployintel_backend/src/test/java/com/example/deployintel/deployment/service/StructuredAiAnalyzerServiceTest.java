package com.example.deployintel.deployment.service;

import com.example.deployintel.ai.config.OllamaProperties;
import com.example.deployintel.ai.service.OllamaService;
import com.example.deployintel.deployment.dto.DeploymentRiskResponse;
import com.example.deployintel.deployment.entity.AIAnalysis;
import com.example.deployintel.deployment.entity.Deployment;
import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.deployment.repository.AIAnalysisRepository;
import com.example.deployintel.gate.entity.RiskLevel;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class StructuredAiAnalyzerServiceTest {

    @Mock private OllamaService ollamaService;
    @Mock private OllamaProperties ollamaProperties;
    @Mock private AIAnalysisRepository aiAnalysisRepository;
    @Spy private ObjectMapper objectMapper = new ObjectMapper();

    @InjectMocks
    private StructuredAiAnalyzerService service;

    @Test
    void parsesStructuredJsonResponse() {
        String raw = "Here is the analysis:\n{\"summary\":\"High risk detected\",\"problems\":[{\"title\":\"Auth regression\",\"severity\":\"HIGH\",\"detail\":\"4 tests failed\"}],\"possibleCauses\":[\"Token bug\"],\"recommendations\":[\"Fix tests\"],\"confidence\":0.91}";
        StructuredAiAnalyzerService.StructuredOutput out = service.parseStructuredJson(raw);

        assertNotNull(out);
        assertEquals("High risk detected", out.summary());
        assertEquals(1, out.problems().size());
        assertEquals("Auth regression", out.problems().get(0).title());
        assertEquals(0.91, out.confidence(), 0.001);
    }

    @Test
    void fallsBackGracefullyWhenOllamaOffline() {
        when(ollamaService.isAvailable()).thenReturn(false);
        when(aiAnalysisRepository.save(any(AIAnalysis.class))).thenAnswer(inv -> inv.getArgument(0));

        Deployment d = Deployment.builder().id(UUID.randomUUID()).version("1.1.2").build();
        DeploymentRiskResponse risk = new DeploymentRiskResponse(
                d.getId(), BigDecimal.valueOf(45), BigDecimal.valueOf(48),
                BigDecimal.valueOf(67), BigDecimal.valueOf(40), BigDecimal.valueOf(49.5),
                RiskLevel.MEDIUM, DeploymentDecision.MANUAL_REVIEW, "Review required",
                "spec-1.0", 0.35, 0.30, 0.20, 0.15, List.of("authentication"), false, OffsetDateTime.now()
        );
        DeploymentRiskEngineService.RiskEvidence ev = new DeploymentRiskEngineService.RiskEvidence(
                100, 4, 0, 1, 0, 35.0, List.of("authentication"), 3
        );

        AIAnalysis saved = service.analyzeAndPersist(d, risk, ev);

        assertEquals("deterministic-fallback", saved.getModelName());
        assertTrue(saved.getSummary().contains("49.5"));
        assertTrue(saved.getProblems().contains("Sensitive modules modified"));
    }
}
