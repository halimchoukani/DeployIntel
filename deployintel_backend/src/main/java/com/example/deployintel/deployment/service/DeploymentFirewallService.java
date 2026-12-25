package com.example.deployintel.deployment.service;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.common.exception.DeploymentNotFoundException;
import com.example.deployintel.common.exception.InvalidDeploymentException;
import com.example.deployintel.common.exception.ProjectNotFoundException;
import com.example.deployintel.common.exception.UserNotFoundException;
import com.example.deployintel.deployment.dto.*;
import com.example.deployintel.deployment.entity.*;
import com.example.deployintel.deployment.repository.*;
import com.example.deployintel.gate.entity.*;
import com.example.deployintel.gate.repository.PerformanceMetricRepository;
import com.example.deployintel.gate.repository.RiskAssessmentRepository;
import com.example.deployintel.gate.repository.SecurityFindingRepository;
import com.example.deployintel.gate.repository.TestRunRepository;
import com.example.deployintel.notification.entity.NotificationType;
import com.example.deployintel.notification.service.NotificationService;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.release.entity.Release;
import com.example.deployintel.release.repository.ReleaseRepository;
import com.example.deployintel.user.entity.User;
import com.example.deployintel.user.entity.UserRole;
import com.example.deployintel.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class DeploymentFirewallService {

    private final DeploymentRepository deploymentRepository;
    private final ProjectRepository projectRepository;
    private final ReleaseRepository releaseRepository;
    private final UserRepository userRepository;
    private final VersionDiffRepository versionDiffRepository;
    private final AIAnalysisRepository aiAnalysisRepository;
    private final AnalystReviewRepository analystReviewRepository;
    private final RiskAssessmentRepository riskAssessmentRepository;
    private final TestRunRepository testRunRepository;
    private final SecurityFindingRepository securityFindingRepository;
    private final PerformanceMetricRepository performanceMetricRepository;
    private final VersionDiffService versionDiffService;
    private final DeploymentRiskEngineService riskEngineService;
    private final StructuredAiAnalyzerService aiAnalyzerService;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Transactional
    public DeploymentSummaryResponse createDeployment(CreateDeploymentRequest request, UUID userId) {
        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ProjectNotFoundException("Project not found: " + request.projectId()));

        // BR01: source and target versions required
        Release source = releaseRepository.findById(request.sourceVersionId())
                .orElseThrow(() -> new InvalidDeploymentException("Source version not found: " + request.sourceVersionId()));
        Release target = releaseRepository.findById(request.targetVersionId())
                .orElseThrow(() -> new InvalidDeploymentException("Target version not found: " + request.targetVersionId()));

        if (source.getId().equals(target.getId())) {
            throw new InvalidDeploymentException("Source and target versions must be different.");
        }
        if (!source.getProject().getId().equals(project.getId()) || !target.getProject().getId().equals(project.getId())) {
            throw new InvalidDeploymentException("Both versions must belong to the selected project.");
        }

        User creator = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        String env = (request.environment() != null && !request.environment().isBlank())
                ? request.environment().trim().toUpperCase()
                : target.getEnvironment().name();

        Deployment deployment = Deployment.builder()
                .project(project)
                .release(target)
                .sourceVersion(source)
                .targetVersion(target)
                .environment(env)
                .status("PENDING")
                .version(target.getVersionNumber())
                .commitSha(target.getCommitSha())
                .branch(target.getBranch())
                .createdBy(creator)
                .createdAt(OffsetDateTime.now())
                .build();

        Deployment saved = deploymentRepository.save(deployment);

        auditService.record(
                creator.getId(), creator.getEmail(),
                "DEPLOYMENT", saved.getId(), "CREATE_DEPLOYMENT",
                null,
                Map.of(
                        "project", project.getName(),
                        "sourceVersion", source.getVersionNumber(),
                        "targetVersion", target.getVersionNumber(),
                        "environment", env
                )
        );

        return DeploymentSummaryResponse.from(saved);
    }

    @Transactional
    public DeploymentSummaryResponse analyzeDeployment(UUID deploymentId, AnalyzeDeploymentRequest req, UUID userId) {
        Deployment deployment = findEntity(deploymentId);
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        deployment.setStatus("ANALYZING");
        deployment.setStartedAt(OffsetDateTime.now());
        deploymentRepository.save(deployment);

        auditService.record(actor.getId(), actor.getEmail(), "DEPLOYMENT", deployment.getId(),
                "START_ANALYSIS", null, Map.of("status", "ANALYZING"));

        // 1. Version Diff (section 7.5 + BR06)
        VersionDiff diff = versionDiffService.computeAndPersist(
                deployment,
                req != null ? req.changedFiles() : null,
                req != null ? req.changedModules() : null,
                actor.getGithubAccessToken()
        );
        List<String> sensitiveModules = versionDiffService.readStringList(diff.getSensitiveModules());

        // 2. Collect or persist test/security/performance evidence (section 7.6)
        DeploymentRiskEngineService.RiskEvidence evidence = collectEvidence(deployment, req, sensitiveModules, diff.getFilesModified());

        // 3. Deterministic Risk Engine (section 7.7 + BR03–BR08)
        DeploymentRiskResponse risk = riskEngineService.evaluateAndPersist(deployment, evidence);

        auditService.record(actor.getId(), actor.getEmail(), "DEPLOYMENT", deployment.getId(),
                "RISK_CALCULATED", null,
                Map.of("riskScore", risk.finalScore(), "riskLevel", risk.riskLevel(), "decision", risk.suggestedDecision()));

        // 4. Structured AI Explanation (section 7.8 — never alters Risk Score)
        AIAnalysis ai = aiAnalyzerService.analyzeAndPersist(deployment, risk, evidence);

        auditService.record(actor.getId(), actor.getEmail(), "DEPLOYMENT", deployment.getId(),
                "AI_ANALYSIS_COMPLETED", null,
                Map.of("model", ai.getModelName(), "confidence", ai.getConfidence()));

        // 5. Final Firewall Decision (section 7.10 + BR09)
        deployment.setRiskScore(risk.finalScore());
        deployment.setRiskLevel(risk.riskLevel());
        deployment.setDecision(risk.suggestedDecision());
        deployment.setDecisionReason(risk.reason());
        deployment.setCompletedAt(OffsetDateTime.now());

        String finalStatus = switch (risk.suggestedDecision()) {
            case ALLOW, OVERRIDE_ALLOW -> "APPROVED";
            case BLOCK, OVERRIDE_BLOCK -> "BLOCKED";
            case MANUAL_REVIEW -> "MANUAL_REVIEW";
            case RETEST -> "PENDING";
        };
        deployment.setStatus(finalStatus);
        Deployment saved = deploymentRepository.save(deployment);

        // Notify project group (in-app + email)
        NotificationType nType = switch (saved.getDecision()) {
            case BLOCK, OVERRIDE_BLOCK -> NotificationType.DEPLOYMENT_BLOCKED;
            case MANUAL_REVIEW -> NotificationType.MANUAL_REVIEW_REQUIRED;
            default -> NotificationType.ANALYSIS_COMPLETED;
        };
        notificationService.notifyProjectGroup(
                saved.getProject().getId(),
                nType,
                "Deployment " + saved.getVersion() + " — " + saved.getDecision(),
                String.format("Project \"%s\" deployment %s evaluated by %s.\nDecision: %s (Risk Score: %s %s).\n%s",
                        saved.getProject().getName(),
                        saved.getVersion(),
                        actor.getEmail(),
                        saved.getDecision(),
                        saved.getRiskScore(),
                        saved.getRiskLevel(),
                        saved.getDecisionReason()),
                "DEPLOYMENT",
                saved.getId(),
                "/deployments/" + saved.getId(),
                true
        );

        return DeploymentSummaryResponse.from(saved);
    }

    /** BR13 / BR14: Creates a NEW deployment analysis run preserving previous history. */
    @Transactional
    public DeploymentSummaryResponse retestDeployment(UUID deploymentId, UUID userId) {
        Deployment previous = findEntity(deploymentId);
        if (previous.getSourceVersion() == null || previous.getTargetVersion() == null) {
            throw new InvalidDeploymentException("Cannot retest deployment without source and target versions.");
        }
        User actor = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        auditService.record(actor.getId(), actor.getEmail(), "DEPLOYMENT", previous.getId(),
                "RETEST_REQUESTED", previous.getDecision(), DeploymentDecision.RETEST);

        Deployment fresh = Deployment.builder()
                .project(previous.getProject())
                .release(previous.getTargetVersion())
                .sourceVersion(previous.getSourceVersion())
                .targetVersion(previous.getTargetVersion())
                .environment(previous.getEnvironment())
                .status("PENDING")
                .version(previous.getTargetVersion().getVersionNumber())
                .commitSha(previous.getTargetVersion().getCommitSha())
                .branch(previous.getTargetVersion().getBranch())
                .createdBy(actor)
                .createdAt(OffsetDateTime.now())
                .build();
        Deployment saved = deploymentRepository.save(fresh);
        return analyzeDeployment(saved.getId(), null, userId);
    }

    /** Human Review / Approve / Block / Override (section 7.9, BR09, BR10, BR11). */
    @Transactional
    public AnalystReviewResponse reviewDeployment(
            UUID deploymentId,
            DeploymentDecision targetDecision,
            String reason,
            boolean isOverride,
            UUID userId
    ) {
        Deployment deployment = findEntity(deploymentId);
        User analyst = userRepository.findById(userId)
                .orElseThrow(() -> new UserNotFoundException("User not found: " + userId));

        String trimmedReason = reason != null ? reason.trim() : "";

        // BR09 & BR10: BLOCK and OVERRIDE strictly require justification
        if ((isOverride || targetDecision == DeploymentDecision.BLOCK || targetDecision == DeploymentDecision.OVERRIDE_BLOCK
                || targetDecision == DeploymentDecision.OVERRIDE_ALLOW) && trimmedReason.isEmpty()) {
            throw new InvalidDeploymentException("A justification reason is required for blocking or overriding a deployment decision.");
        }

        // Role check per spec §18
        if (isOverride || targetDecision == DeploymentDecision.OVERRIDE_ALLOW || targetDecision == DeploymentDecision.OVERRIDE_BLOCK) {
            if (analyst.getRole() != UserRole.ADMIN && analyst.getRole() != UserRole.SECURITY_ANALYST) {
                throw new AccessDeniedException("Only SECURITY_ANALYST or ADMIN can override a deployment firewall decision.");
            }
        } else if (targetDecision == DeploymentDecision.BLOCK) {
            if (analyst.getRole() == UserRole.DEVELOPER) {
                throw new AccessDeniedException("DEVELOPER role cannot manually block deployments.");
            }
        }

        DeploymentDecision previousDecision = deployment.getDecision();
        if (trimmedReason.isEmpty()) {
            trimmedReason = "Decision confirmed by " + analyst.getEmail();
        }

        AnalystReview review = AnalystReview.builder()
                .deployment(deployment)
                .analyst(analyst)
                .aiDecision(previousDecision)
                .analystDecision(targetDecision)
                .reason(trimmedReason)
                .override(isOverride)
                .createdAt(OffsetDateTime.now())
                .build();
        AnalystReview savedReview = analystReviewRepository.save(review);

        deployment.setDecision(targetDecision);
        deployment.setDecisionReason(trimmedReason);
        deployment.setReviewedBy(analyst);
        deployment.setStatus(switch (targetDecision) {
            case ALLOW, OVERRIDE_ALLOW -> "APPROVED";
            case BLOCK, OVERRIDE_BLOCK -> "BLOCKED";
            case RETEST -> "PENDING";
            case MANUAL_REVIEW -> "MANUAL_REVIEW";
        });
        deploymentRepository.save(deployment);

        String action = isOverride ? "OVERRIDE_DECISION"
                : (targetDecision == DeploymentDecision.ALLOW ? "APPROVE_DEPLOYMENT" : "BLOCK_DEPLOYMENT");
        auditService.record(
                analyst.getId(), analyst.getEmail(),
                "DEPLOYMENT", deployment.getId(), action,
                previousDecision,
                Map.of("newDecision", targetDecision, "reason", trimmedReason, "override", isOverride)
        );

        notificationService.notifyProjectGroup(
                deployment.getProject().getId(),
                isOverride ? NotificationType.OVERRIDE_RECORDED
                        : (targetDecision == DeploymentDecision.ALLOW ? NotificationType.DEPLOYMENT_APPROVED : NotificationType.DEPLOYMENT_BLOCKED),
                "Deployment " + deployment.getVersion() + " reviewed: " + targetDecision,
                String.format("%s reviewed deployment %s in project \"%s\" (%s → %s).\nJustification: %s",
                        analyst.getEmail(),
                        deployment.getVersion(),
                        deployment.getProject().getName(),
                        previousDecision,
                        targetDecision,
                        trimmedReason),
                "DEPLOYMENT",
                deployment.getId(),
                "/deployments/" + deployment.getId(),
                true
        );

        return toReviewResponse(savedReview);
    }

    @Transactional(readOnly = true)
    public List<DeploymentSummaryResponse> listAll(UUID projectId) {
        List<Deployment> items = projectId != null
                ? deploymentRepository.findByProjectIdOrderByCreatedAtDesc(projectId)
                : deploymentRepository.findAllByOrderByCreatedAtDesc();
        return items.stream().map(DeploymentSummaryResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public DeploymentSummaryResponse getOne(UUID id) {
        return DeploymentSummaryResponse.from(findEntity(id));
    }

    @Transactional(readOnly = true)
    public VersionDiffResponse getDiff(UUID deploymentId) {
        findEntity(deploymentId);
        return versionDiffRepository.findFirstByDeploymentIdOrderByCreatedAtDesc(deploymentId)
                .map(versionDiffService::toResponse)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public DeploymentRiskResponse getRisk(UUID deploymentId) {
        Deployment d = findEntity(deploymentId);
        RiskAssessment a = riskAssessmentRepository.findFirstByDeploymentIdOrderByCalculatedAtDesc(deploymentId)
                .orElse(null);
        if (a == null) return null;

        DeploymentRiskEngineService.FactorWeights w = riskEngineService.loadConfiguredWeights(d.getProject().getId());
        List<String> sensitive = versionDiffRepository.findFirstByDeploymentIdOrderByCreatedAtDesc(deploymentId)
                .map(diff -> versionDiffService.readStringList(diff.getSensitiveModules()))
                .orElse(List.of());
        boolean hasCritical = !securityFindingRepository.findByDeploymentIdAndSeverity(deploymentId, Severity.CRITICAL).isEmpty();

        return new DeploymentRiskResponse(
                d.getId(),
                a.getSecurityScore(),
                a.getTestScore(),
                a.getPerformanceScore(),
                a.getRegressionScore(),
                a.getFinalScore(),
                a.getRiskLevel(),
                d.getDecision(),
                d.getDecisionReason(),
                a.getRuleVersion(),
                w.security(),
                w.test(),
                w.performance(),
                w.regression(),
                sensitive,
                hasCritical,
                a.getCalculatedAt()
        );
    }

    @Transactional
    public DeploymentRiskResponse recalculateRisk(UUID deploymentId, UUID userId) {
        Deployment d = findEntity(deploymentId);
        VersionDiff diff = versionDiffRepository.findFirstByDeploymentIdOrderByCreatedAtDesc(deploymentId).orElse(null);
        List<String> sensitive = diff != null ? versionDiffService.readStringList(diff.getSensitiveModules()) : List.of();
        int modifiedFiles = diff != null ? diff.getFilesModified() : 0;

        DeploymentRiskEngineService.RiskEvidence evidence = collectEvidence(d, null, sensitive, modifiedFiles);
        DeploymentRiskResponse risk = riskEngineService.evaluateAndPersist(d, evidence);

        d.setRiskScore(risk.finalScore());
        d.setRiskLevel(risk.riskLevel());
        d.setDecision(risk.suggestedDecision());
        d.setDecisionReason(risk.reason());
        deploymentRepository.save(d);

        User actor = userRepository.findById(userId).orElse(null);
        auditService.record(
                userId, actor != null ? actor.getEmail() : null,
                "DEPLOYMENT", d.getId(), "RISK_CALCULATED",
                null, Map.of("riskScore", risk.finalScore(), "riskLevel", risk.riskLevel())
        );

        return risk;
    }

    @Transactional(readOnly = true)
    public AIAnalysisResponse getLatestAiAnalysis(UUID deploymentId) {
        findEntity(deploymentId);
        return aiAnalysisRepository.findFirstByDeploymentIdOrderByCreatedAtDesc(deploymentId)
                .map(aiAnalyzerService::toResponse)
                .orElse(null);
    }

    @Transactional
    public AIAnalysisResponse regenerateAiAnalysis(UUID deploymentId, UUID userId) {
        Deployment d = findEntity(deploymentId);
        DeploymentRiskResponse risk = getRisk(deploymentId);
        if (risk == null) {
            risk = recalculateRisk(deploymentId, userId);
        }
        VersionDiff diff = versionDiffRepository.findFirstByDeploymentIdOrderByCreatedAtDesc(deploymentId).orElse(null);
        List<String> sensitive = diff != null ? versionDiffService.readStringList(diff.getSensitiveModules()) : List.of();
        int modifiedFiles = diff != null ? diff.getFilesModified() : 0;
        DeploymentRiskEngineService.RiskEvidence evidence = collectEvidence(d, null, sensitive, modifiedFiles);

        AIAnalysis saved = aiAnalyzerService.analyzeAndPersist(d, risk, evidence);
        return aiAnalyzerService.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AIAnalysisResponse> listRecentAiAnalyses() {
        return aiAnalysisRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(aiAnalyzerService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<AnalystReviewResponse> getReviews(UUID deploymentId) {
        findEntity(deploymentId);
        return analystReviewRepository.findByDeploymentIdOrderByCreatedAtDesc(deploymentId).stream()
                .map(this::toReviewResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TestRun> getTestRuns(UUID deploymentId) {
        findEntity(deploymentId);
        return testRunRepository.findByDeploymentIdOrderByStartedAtDesc(deploymentId);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> getDashboardKpis() {
        List<Deployment> all = deploymentRepository.findAll();
        long total = all.size();
        long blocked = all.stream().filter(d -> d.getDecision() == DeploymentDecision.BLOCK || d.getDecision() == DeploymentDecision.OVERRIDE_BLOCK).count();
        long allowed = all.stream().filter(d -> d.getDecision() == DeploymentDecision.ALLOW || d.getDecision() == DeploymentDecision.OVERRIDE_ALLOW).count();
        long review = all.stream().filter(d -> d.getDecision() == DeploymentDecision.MANUAL_REVIEW).count();
        double avgRisk = all.stream()
                .map(Deployment::getRiskScore)
                .filter(Objects::nonNull)
                .mapToDouble(BigDecimal::doubleValue)
                .average()
                .orElse(0.0);
        long overrides = analystReviewRepository.countByOverrideTrue();

        return Map.of(
                "totalDeployments", total,
                "blockedDeployments", blocked,
                "allowedDeployments", allowed,
                "manualReviewDeployments", review,
                "averageRiskScore", BigDecimal.valueOf(avgRisk).setScale(1, RoundingMode.HALF_UP),
                "totalOverrides", overrides
        );
    }

    private DeploymentRiskEngineService.RiskEvidence collectEvidence(
            Deployment deployment,
            AnalyzeDeploymentRequest req,
            List<String> sensitiveModules,
            int modifiedFilesCount
    ) {
        int totalTests = 0;
        int failedTests = 0;
        int critical = 0;
        int high = 0;
        int medium = 0;
        double perfChange = 0.0;

        if (req != null && req.totalTests() != null) {
            totalTests = req.totalTests();
            failedTests = req.failedTests() != null ? req.failedTests() : 0;
            critical = req.criticalSecurityFindings() != null ? req.criticalSecurityFindings() : 0;
            high = req.highSecurityFindings() != null ? req.highSecurityFindings() : 0;
            medium = req.mediumSecurityFindings() != null ? req.mediumSecurityFindings() : 0;
            perfChange = req.performanceChangePercent() != null ? req.performanceChangePercent().doubleValue() : 0.0;

            persistProvidedEvidence(deployment, totalTests, failedTests, critical, high, medium, perfChange);
        } else {
            // Read existing persisted evidence for this deployment
            List<TestRun> runs = testRunRepository.findByDeploymentIdOrderByStartedAtDesc(deployment.getId());
            for (TestRun r : runs) {
                totalTests += r.getTotalTests() != null ? r.getTotalTests() : 0;
                failedTests += r.getFailedTests() != null ? r.getFailedTests() : 0;
            }
            List<SecurityFinding> findings = securityFindingRepository.findByDeploymentId(deployment.getId());
            for (SecurityFinding f : findings) {
                if (f.getSeverity() == Severity.CRITICAL) critical++;
                else if (f.getSeverity() == Severity.HIGH) high++;
                else if (f.getSeverity() == Severity.MEDIUM) medium++;
            }
            List<PerformanceMetric> metrics = performanceMetricRepository.findByDeploymentId(deployment.getId());
            for (PerformanceMetric m : metrics) {
                if (m.getChangePercent() != null && m.getChangePercent().doubleValue() > perfChange) {
                    perfChange = m.getChangePercent().doubleValue();
                }
            }
        }

        return new DeploymentRiskEngineService.RiskEvidence(
                totalTests, failedTests, critical, high, medium, perfChange, sensitiveModules, modifiedFilesCount
        );
    }

    private void persistProvidedEvidence(
            Deployment deployment,
            int totalTests,
            int failedTests,
            int critical,
            int high,
            int medium,
            double perfChange
    ) {
        OffsetDateTime now = OffsetDateTime.now();
        if (totalTests > 0 || failedTests > 0) {
            TestRun run = TestRun.builder()
                    .deployment(deployment)
                    .project(deployment.getProject())
                    .type(TestRunType.INTEGRATION)
                    .status(failedTests > 0 ? TestRunStatus.FAILED : TestRunStatus.PASSED)
                    .totalTests(totalTests)
                    .passedTests(Math.max(0, totalTests - failedTests))
                    .failedTests(failedTests)
                    .skippedTests(0)
                    .durationMs(1250L)
                    .startedAt(now)
                    .completedAt(now)
                    .logs("Deployment firewall evaluation run: " + (totalTests - failedTests) + "/" + totalTests + " passed.")
                    .build();
            testRunRepository.save(run);
        }

        for (int i = 0; i < critical; i++) {
            securityFindingRepository.save(SecurityFinding.builder()
                    .deployment(deployment).tool("DeployIntel-SAST").category(SecurityCategory.SAST)
                    .title("Critical vulnerability #" + (i + 1))
                    .description("Critical security finding detected during firewall scan.")
                    .severity(Severity.CRITICAL).status(FindingStatus.OPEN).createdAt(now).build());
        }
        for (int i = 0; i < high; i++) {
            securityFindingRepository.save(SecurityFinding.builder()
                    .deployment(deployment).tool("DeployIntel-SAST").category(SecurityCategory.SAST)
                    .title("High-severity security finding #" + (i + 1))
                    .description("High-severity issue detected during firewall scan.")
                    .severity(Severity.HIGH).status(FindingStatus.OPEN).createdAt(now).build());
        }
        for (int i = 0; i < medium; i++) {
            securityFindingRepository.save(SecurityFinding.builder()
                    .deployment(deployment).tool("DeployIntel-SCA").category(SecurityCategory.DEPENDENCY)
                    .title("Medium-severity dependency issue #" + (i + 1))
                    .description("Medium-severity finding detected during dependency audit.")
                    .severity(Severity.MEDIUM).status(FindingStatus.OPEN).createdAt(now).build());
        }

        if (perfChange > 0) {
            performanceMetricRepository.save(PerformanceMetric.builder()
                    .deployment(deployment)
                    .metricName("RESPONSE_TIME")
                    .previousValue(BigDecimal.valueOf(200))
                    .currentValue(BigDecimal.valueOf(200 * (1 + perfChange / 100.0)).setScale(2, RoundingMode.HALF_UP))
                    .unit("ms")
                    .changePercent(BigDecimal.valueOf(perfChange).setScale(2, RoundingMode.HALF_UP))
                    .threshold(BigDecimal.valueOf(20))
                    .status(perfChange > 20 ? MetricStatus.FAILED : MetricStatus.PASSED)
                    .build());
        }
    }

    private Deployment findEntity(UUID id) {
        return deploymentRepository.findById(id)
                .orElseThrow(() -> new DeploymentNotFoundException("Deployment not found: " + id));
    }

    private AnalystReviewResponse toReviewResponse(AnalystReview r) {
        return new AnalystReviewResponse(
                r.getId(),
                r.getDeployment().getId(),
                r.getAnalyst() != null ? r.getAnalyst().getId() : null,
                r.getAnalyst() != null ? r.getAnalyst().getEmail() : null,
                r.getAnalyst() != null ? r.getAnalyst().getRole().name() : null,
                r.getAiDecision(),
                r.getAnalystDecision(),
                r.getReason(),
                Boolean.TRUE.equals(r.getOverride()),
                r.getCreatedAt()
        );
    }
}
