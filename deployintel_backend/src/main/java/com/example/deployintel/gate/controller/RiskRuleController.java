package com.example.deployintel.gate.controller;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.gate.entity.RiskRule;
import com.example.deployintel.gate.repository.RiskRuleRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/risk-rules")
@RequiredArgsConstructor
public class RiskRuleController {

    private final RiskRuleRepository riskRuleRepository;
    private final AuditService auditService;

    public record UpdateRiskRuleRequest(
            String name,
            BigDecimal weight,
            BigDecimal threshold,
            Boolean enabled
    ) {}

    @GetMapping
    public ResponseEntity<List<RiskRule>> list() {
        return ResponseEntity.ok(riskRuleRepository.findAll());
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY_ANALYST')")
    public ResponseEntity<RiskRule> create(@RequestBody RiskRule rule, Authentication authentication) {
        rule.setId(null);
        if (rule.getVersion() == null || rule.getVersion().isBlank()) rule.setVersion("spec-1.0");
        rule.setCreatedAt(OffsetDateTime.now());
        RiskRule saved = riskRuleRepository.save(rule);
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", saved.getId(),
                "CREATE_RISK_RULE", null, saved.getName());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SECURITY_ANALYST')")
    public ResponseEntity<RiskRule> update(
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

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Void> delete(@PathVariable UUID id, Authentication authentication) {
        riskRuleRepository.deleteById(id);
        UserPrincipal principal = (UserPrincipal) authentication.getPrincipal();
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", id,
                "DELETE_RISK_RULE", id.toString(), null);
        return ResponseEntity.noContent().build();
    }
}
