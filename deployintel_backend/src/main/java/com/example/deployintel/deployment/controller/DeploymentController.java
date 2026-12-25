package com.example.deployintel.deployment.controller;

import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.deployment.dto.*;
import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.deployment.service.DeploymentFirewallService;
import com.example.deployintel.gate.entity.TestRun;
import com.example.deployintel.gate.dto.TestRunSummaryDto;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/deployments")
@RequiredArgsConstructor
public class DeploymentController {

    private final DeploymentFirewallService firewallService;

    @GetMapping
    public ResponseEntity<List<DeploymentSummaryResponse>> list(
            @RequestParam(required = false) UUID projectId
    ) {
        return ResponseEntity.ok(firewallService.listAll(projectId));
    }

    @GetMapping("/kpis")
    public ResponseEntity<Map<String, Object>> kpis() {
        return ResponseEntity.ok(firewallService.getDashboardKpis());
    }

    @GetMapping("/ai-analyses")
    public ResponseEntity<List<AIAnalysisResponse>> recentAiAnalyses() {
        return ResponseEntity.ok(firewallService.listRecentAiAnalyses());
    }

    @PostMapping
    public ResponseEntity<DeploymentSummaryResponse> create(
            @Valid @RequestBody CreateDeploymentRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(firewallService.createDeployment(request, principal.getId()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<DeploymentSummaryResponse> getOne(@PathVariable UUID id) {
        return ResponseEntity.ok(firewallService.getOne(id));
    }

    @PostMapping("/{id}/analyze")
    public ResponseEntity<DeploymentSummaryResponse> analyze(
            @PathVariable UUID id,
            @RequestBody(required = false) AnalyzeDeploymentRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.analyzeDeployment(id, request, principal.getId()));
    }

    @PostMapping("/{id}/retest")
    public ResponseEntity<DeploymentSummaryResponse> retest(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.retestDeployment(id, principal.getId()));
    }

    @GetMapping("/{id}/diff")
    public ResponseEntity<VersionDiffResponse> getDiff(@PathVariable UUID id) {
        VersionDiffResponse diff = firewallService.getDiff(id);
        return diff != null ? ResponseEntity.ok(diff) : ResponseEntity.noContent().build();
    }

    @GetMapping("/{id}/tests")
    public ResponseEntity<List<TestRunSummaryDto>> getTests(@PathVariable UUID id) {
        List<TestRunSummaryDto> items = firewallService.getTestRuns(id).stream()
                .map(r -> TestRunSummaryDto.builder()
                        .id(r.getId())
                        .type(r.getType())
                        .status(r.getStatus())
                        .totalTests(r.getTotalTests() != null ? r.getTotalTests() : 0)
                        .passedTests(r.getPassedTests() != null ? r.getPassedTests() : 0)
                        .failedTests(r.getFailedTests() != null ? r.getFailedTests() : 0)
                        .durationMs(r.getDurationMs())
                        .completedAt(r.getCompletedAt())
                        .aiSuggestion(r.getAiSuggestion())
                        .aiModel(r.getAiModel())
                        .build())
                .toList();
        return ResponseEntity.ok(items);
    }

    @GetMapping("/{id}/risk")
    public ResponseEntity<DeploymentRiskResponse> getRisk(@PathVariable UUID id) {
        DeploymentRiskResponse risk = firewallService.getRisk(id);
        return risk != null ? ResponseEntity.ok(risk) : ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/risk/recalculate")
    public ResponseEntity<DeploymentRiskResponse> recalculateRisk(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.recalculateRisk(id, principal.getId()));
    }

    @GetMapping("/{id}/ai-analysis")
    public ResponseEntity<AIAnalysisResponse> getAiAnalysis(@PathVariable UUID id) {
        AIAnalysisResponse ai = firewallService.getLatestAiAnalysis(id);
        return ai != null ? ResponseEntity.ok(ai) : ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/ai-analysis")
    public ResponseEntity<AIAnalysisResponse> generateAiAnalysis(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.regenerateAiAnalysis(id, principal.getId()));
    }

    @GetMapping("/{id}/reviews")
    public ResponseEntity<List<AnalystReviewResponse>> getReviews(@PathVariable UUID id) {
        return ResponseEntity.ok(firewallService.getReviews(id));
    }

    @PostMapping("/{id}/approve")
    public ResponseEntity<AnalystReviewResponse> approve(
            @PathVariable UUID id,
            @RequestBody(required = false) ReviewDeploymentRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.reviewDeployment(
                id, DeploymentDecision.ALLOW, request != null ? request.reason() : null, false, principal.getId()
        ));
    }

    @PostMapping("/{id}/block")
    public ResponseEntity<AnalystReviewResponse> block(
            @PathVariable UUID id,
            @RequestBody ReviewDeploymentRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(firewallService.reviewDeployment(
                id, DeploymentDecision.BLOCK, request.reason(), false, principal.getId()
        ));
    }

    @PostMapping("/{id}/override")
    public ResponseEntity<AnalystReviewResponse> override(
            @PathVariable UUID id,
            @RequestBody ReviewDeploymentRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        DeploymentDecision target = request.decision() != null ? request.decision() : DeploymentDecision.OVERRIDE_ALLOW;
        return ResponseEntity.ok(firewallService.reviewDeployment(
                id, target, request.reason(), true, principal.getId()
        ));
    }
}
