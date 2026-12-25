package com.example.deployintel.gate.controller;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.gate.entity.RiskRule;
import com.example.deployintel.gate.repository.RiskRuleRepository;
import com.example.deployintel.gate.service.RiskRuleService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class RiskRuleController {

    private final RiskRuleRepository riskRuleRepository;
    private final RiskRuleService riskRuleService;
    private final AuditService auditService;

    public record UpdateRiskRuleRequest(
            String name,
            BigDecimal weight,
            BigDecimal threshold,
            Boolean enabled
    ) {}

    // ─── Per-Project Risk Rules (OWNER, SECURITY_ANALYST, or ADMIN) ──────────

    @GetMapping("/projects/{projectId}/risk-rules")
    public ResponseEntity<Map<String, Object>> listProjectRules(
            @PathVariable UUID projectId,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        List<RiskRule> rules = riskRuleService.getProjectRules(projectId);
        boolean canEdit = riskRuleService.canModifyProjectRules(principal, projectId);
        return ResponseEntity.ok(Map.of(
                "rules", rules,
                "canEdit", canEdit
        ));
    }

    @PostMapping("/projects/{projectId}/risk-rules")
    public ResponseEntity<RiskRule> createProjectRule(
            @PathVariable UUID projectId,
            @RequestBody RiskRule rule,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(riskRuleService.createProjectRule(principal, projectId, rule));
    }

    @PutMapping("/projects/{projectId}/risk-rules/{ruleId}")
    public ResponseEntity<RiskRule> updateProjectRule(
            @PathVariable UUID projectId,
            @PathVariable UUID ruleId,
            @RequestBody UpdateRiskRuleRequest request,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        return ResponseEntity.ok(riskRuleService.updateProjectRule(
                principal, projectId, ruleId, request.name(), request.weight(), request.threshold(), request.enabled()
        ));
    }

    @DeleteMapping("/projects/{projectId}/risk-rules/{ruleId}")
    public ResponseEntity<Void> deleteProjectRule(
            @PathVariable UUID projectId,
            @PathVariable UUID ruleId,
            Authentication authentication
    ) {
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        riskRuleService.deleteProjectRule(principal, projectId, ruleId);
        return ResponseEntity.noContent().build();
    }

    // ─── Global Default Templates ────────────────────────────────────────────

    @GetMapping("/risk-rules")
    public ResponseEntity<List<RiskRule>> listGlobalTemplates() {
        return ResponseEntity.ok(riskRuleService.getGlobalTemplates());
    }

    @PostMapping("/risk-rules")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY_ANALYST')")
    public ResponseEntity<RiskRule> createGlobal(@RequestBody RiskRule rule, Authentication authentication) {
        rule.setId(null);
        rule.setProjectId(null);
        if (rule.getVersion() == null || rule.getVersion().isBlank()) rule.setVersion("spec-1.0");
        rule.setCreatedAt(OffsetDateTime.now());
        RiskRule saved = riskRuleRepository.save(rule);
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", saved.getId(),
                "CREATE_RISK_RULE", null, saved.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/risk-rules/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY_ANALYST')")
    public ResponseEntity<RiskRule> updateGlobal(
            @PathVariable UUID id,
            @RequestBody UpdateRiskRuleRequest request,
            Authentication authentication
    ) {
        RiskRule rule = riskRuleRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Risk rule not found: " + id));
        BigDecimal oldWeight = rule.getWeight();
        if (request.name() != null && !request.name().isBlank()) rule.setName(request.name().trim());
        if (request.weight() != null) rule.setWeight(request.weight());
        if (request.threshold() != null) rule.setThreshold(request.threshold());
        if (request.enabled() != null) rule.setEnabled(request.enabled());

        RiskRule saved = riskRuleRepository.save(rule);
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", saved.getId(),
                "UPDATE_RISK_RULE", oldWeight, saved.getWeight());
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/risk-rules/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> deleteGlobal(@PathVariable UUID id, Authentication authentication) {
        riskRuleRepository.deleteById(id);
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", id,
                "DELETE_RISK_RULE", id.toString(), null);
        return ResponseEntity.noContent().build();
    }
}
