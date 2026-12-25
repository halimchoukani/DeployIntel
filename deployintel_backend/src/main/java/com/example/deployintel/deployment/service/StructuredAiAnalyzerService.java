package com.example.deployintel.deployment.service;

import com.example.deployintel.ai.config.OllamaProperties;
import com.example.deployintel.ai.service.OllamaService;
import com.example.deployintel.deployment.dto.AIAnalysisResponse;
import com.example.deployintel.deployment.dto.AIAnalysisResponse.ProblemItem;
import com.example.deployintel.deployment.dto.DeploymentRiskResponse;
import com.example.deployintel.deployment.entity.AIAnalysis;
import com.example.deployintel.deployment.entity.Deployment;
import com.example.deployintel.deployment.repository.AIAnalysisRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.*;

/**
 * Structured AI Analyzer per Cahier des charges §7.8 & BR07/BR08.
 * Generates JSON explanations and recommendations without ever modifying the Risk Score.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StructuredAiAnalyzerService {

    public static final String PROMPT_VERSION = "spec-v1.0";

    private final OllamaService ollamaService;
    private final OllamaProperties ollamaProperties;
    private final AIAnalysisRepository aiAnalysisRepository;
    private final ObjectMapper objectMapper;

    @Transactional
    public AIAnalysis analyzeAndPersist(
            Deployment deployment,
            DeploymentRiskResponse risk,
            DeploymentRiskEngineService.RiskEvidence evidence
    ) {
        long start = System.currentTimeMillis();
        String prevVersion = deployment.getSourceVersion() != null ? deployment.getSourceVersion().getVersionNumber() : "initial";
        String newVersion = deployment.getTargetVersion() != null ? deployment.getTargetVersion().getVersionNumber() : deployment.getVersion();

        StructuredOutput output = null;
        String modelName = "deterministic-fallback";

        try {
            if (ollamaService.isAvailable()) {
                Map<String, Object> inputPayload = new LinkedHashMap<>();
                inputPayload.put("previousVersion", prevVersion);
                inputPayload.put("newVersion", newVersion);
                inputPayload.put("riskScore", risk.finalScore());
                inputPayload.put("riskLevel", risk.riskLevel().name());
                inputPayload.put("failedTests", evidence.failedTests());
                inputPayload.put("securityIssues", evidence.criticalFindings() + evidence.highFindings() + evidence.mediumFindings());
                inputPayload.put("performanceChange", evidence.performanceChangePercent());
                inputPayload.put("modifiedModules", evidence.sensitiveModules());

                String systemPrompt = "You are DeployIntel AI Risk Analyst. Reply ONLY with valid JSON matching: " +
                        "{\"summary\":\"...\",\"problems\":[{\"title\":\"...\",\"severity\":\"HIGH\",\"detail\":\"...\"}]," +
                        "\"possibleCauses\":[\"...\"],\"recommendations\":[\"...\"],\"confidence\":0.85}. " +
                        "Never change or propose a different numeric riskScore. Distinguish facts from hypotheses.";
                String userPrompt = "Analyze this deployment evaluation payload:\n" + objectMapper.writeValueAsString(inputPayload);

                String raw = ollamaService.generateText(systemPrompt, userPrompt);
                output = parseStructuredJson(raw);
                if (output != null) {
                    modelName = ollamaProperties.getModel();
                }
            }
        } catch (Exception e) {
            log.warn("LLM analysis failed, using structured fallback: {}", e.getMessage());
        }

        if (output == null) {
            output = buildDeterministicFallback(prevVersion, newVersion, risk, evidence);
        }

        long elapsed = System.currentTimeMillis() - start;

        AIAnalysis entity = AIAnalysis.builder()
                .deployment(deployment)
                .modelName(modelName)
                .promptVersion(PROMPT_VERSION)
                .summary(output.summary())
                .problems(writeJson(output.problems()))
                .possibleCauses(writeJson(output.possibleCauses()))
                .recommendations(writeJson(output.recommendations()))
                .confidence(BigDecimal.valueOf(output.confidence()).setScale(4, RoundingMode.HALF_UP))
                .processingTimeMs(elapsed)
                .createdAt(OffsetDateTime.now())
                .build();

        return aiAnalysisRepository.save(entity);
    }

    StructuredOutput parseStructuredJson(String raw) {
        if (raw == null || raw.isBlank()) return null;
        int start = raw.indexOf('{');
        int end = raw.lastIndexOf('}');
        if (start < 0 || end <= start) return null;
        try {
            JsonNode root = objectMapper.readTree(raw.substring(start, end + 1));
            String summary = root.path("summary").asText(null);
            if (summary == null || summary.isBlank()) return null;

            List<ProblemItem> problems = new ArrayList<>();
            JsonNode pNode = root.path("problems");
            if (pNode.isArray()) {
                for (JsonNode item : pNode) {
                    problems.add(new ProblemItem(
                            item.path("title").asText("Issue detected"),
                            item.path("severity").asText("MEDIUM"),
                            item.path("detail").asText("")
                    ));
                }
            }
            List<String> causes = readJsonArray(root.path("possibleCauses"));
            List<String> recs = readJsonArray(root.path("recommendations"));
            double confidence = Math.max(0.1, Math.min(0.99, root.path("confidence").asDouble(0.8)));

            return new StructuredOutput(summary, problems, causes, recs, confidence);
        } catch (Exception e) {
            return null;
        }
    }

    private StructuredOutput buildDeterministicFallback(
            String prevVersion,
            String newVersion,
            DeploymentRiskResponse risk,
            DeploymentRiskEngineService.RiskEvidence e
    ) {
        List<ProblemItem> problems = new ArrayList<>();
        List<String> causes = new ArrayList<>();
        List<String> recommendations = new ArrayList<>();

        if (e.criticalFindings() > 0) {
            problems.add(new ProblemItem(
                    "Critical security vulnerability detected",
                    "CRITICAL",
                    e.criticalFindings() + " critical SAST/SCA finding(s) triggered an automatic deployment block (BR03)."
            ));
            causes.add("Unvalidated input, insecure dependency, or exposed secret introduced in " + newVersion + ".");
            recommendations.add("Remediate all CRITICAL security findings before re-running the deployment gate.");
        }
        if (e.highFindings() > 0) {
            problems.add(new ProblemItem(
                    "High-severity security finding",
                    "HIGH",
                    e.highFindings() + " high-severity finding(s) detected."
            ));
            recommendations.add("Review security scanner findings and verify authorization/sanitization rules.");
        }
        if (e.failedTests() > 0) {
            problems.add(new ProblemItem(
                    "Test suite failures",
                    e.failedTests() >= 3 ? "HIGH" : "MEDIUM",
                    e.failedTests() + " of " + Math.max(e.totalTests(), e.failedTests()) + " tests failed."
            ));
            causes.add("Behavioral regression introduced between " + prevVersion + " and " + newVersion + ".");
            recommendations.add("Fix failing integration/unit tests and confirm backward compatibility.");
        }
        if (e.performanceChangePercent() > 15.0) {
            problems.add(new ProblemItem(
                    "Performance degradation",
                    e.performanceChangePercent() > 30.0 ? "HIGH" : "MEDIUM",
                    String.format("Response time increased by +%.1f%% compared to baseline.", e.performanceChangePercent())
            ));
            causes.add("Inefficient database query, missing cache, or blocking I/O in hot path.");
            recommendations.add("Profile slow endpoints and optimize queries before promoting to production.");
        }
        if (e.sensitiveModules() != null && !e.sensitiveModules().isEmpty()) {
            problems.add(new ProblemItem(
                    "Sensitive modules modified",
                    "MEDIUM",
                    "Changes touched sensitive area(s): " + String.join(", ", e.sensitiveModules()) + "."
            ));
            causes.add("High blast-radius modules require stricter verification (BR06).");
            recommendations.add("Request peer review from a Security Analyst on modified sensitive modules.");
        }

        if (problems.isEmpty()) {
            recommendations.add("Proceed with standard production monitoring after deployment.");
            recommendations.add("Keep rollback plan ready for the first 30 minutes post-release.");
        }

        String summary = switch (risk.riskLevel()) {
            case CRITICAL -> String.format(
                    "Critical deployment risk detected (%s → %s, score %.1f/100). Automatic firewall decision: %s.",
                    prevVersion, newVersion, risk.finalScore(), risk.suggestedDecision());
            case HIGH -> String.format(
                    "High deployment risk detected (%s → %s, score %.1f/100). %d issue(s) require resolution before production.",
                    prevVersion, newVersion, risk.finalScore(), problems.size());
            case MEDIUM -> String.format(
                    "Moderate deployment risk (%s → %s, score %.1f/100). Human review is recommended before promoting.",
                    prevVersion, newVersion, risk.finalScore());
            case LOW -> String.format(
                    "Low deployment risk (%s → %s, score %.1f/100). All mandatory firewall checks look healthy.",
                    prevVersion, newVersion, risk.finalScore());
        };

        double confidence = 0.87;
        return new StructuredOutput(summary, problems, causes, recommendations, confidence);
    }

    public AIAnalysisResponse toResponse(AIAnalysis entity) {
        return new AIAnalysisResponse(
                entity.getId(),
                entity.getDeployment().getId(),
                entity.getModelName(),
                entity.getPromptVersion(),
                entity.getSummary(),
                readProblems(entity.getProblems()),
                readStringList(entity.getPossibleCauses()),
                readStringList(entity.getRecommendations()),
                entity.getConfidence(),
                entity.getProcessingTimeMs(),
                entity.getCreatedAt()
        );
    }

    private List<String> readJsonArray(JsonNode node) {
        List<String> out = new ArrayList<>();
        if (node != null && node.isArray()) {
            for (JsonNode n : node) out.add(n.asText());
        }
        return out;
    }

    private List<ProblemItem> readProblems(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private List<String> readStringList(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }

    private String writeJson(Object obj) {
        try {
            return objectMapper.writeValueAsString(obj);
        } catch (Exception e) {
            return "[]";
        }
    }

    public record StructuredOutput(
            String summary,
            List<ProblemItem> problems,
            List<String> possibleCauses,
            List<String> recommendations,
            double confidence
    ) {}
}
