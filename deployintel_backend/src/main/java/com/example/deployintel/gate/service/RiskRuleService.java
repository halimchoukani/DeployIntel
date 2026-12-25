package com.example.deployintel.gate.service;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.common.exception.ProjectAccessDeniedException;
import com.example.deployintel.common.exception.ProjectNotFoundException;
import com.example.deployintel.gate.entity.RiskRule;
import com.example.deployintel.gate.entity.RuleCategory;
import com.example.deployintel.gate.entity.Severity;
import com.example.deployintel.gate.repository.RiskRuleRepository;
import com.example.deployintel.notification.entity.NotificationType;
import com.example.deployintel.notification.service.NotificationService;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.member.entity.ProjectMember;
import com.example.deployintel.project.member.entity.ProjectRole;
import com.example.deployintel.project.member.repository.ProjectMemberRepository;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.user.entity.UserRole;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class RiskRuleService {

    private final RiskRuleRepository riskRuleRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMemberRepository projectMemberRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Transactional
    public List<RiskRule> getProjectRules(UUID projectId) {
        if (!projectRepository.existsById(projectId)) {
            throw new ProjectNotFoundException("Project not found: " + projectId);
        }
        if (!riskRuleRepository.existsByProjectId(projectId)) {
            seedDefaultRulesForProject(projectId);
        }
        return riskRuleRepository.findByProjectIdOrderByCreatedAtAsc(projectId);
    }

    @Transactional
    public List<RiskRule> seedDefaultRulesForProject(UUID projectId) {
        OffsetDateTime now = OffsetDateTime.now();
        List<RiskRule> defaults = List.of(
                RiskRule.builder().projectId(projectId).name("Spec Factor: Security Risk Weight")
                        .category(RuleCategory.SECURITY).weight(BigDecimal.valueOf(35)).threshold(BigDecimal.ZERO)
                        .severity(Severity.CRITICAL).enabled(true).version("spec-1.0").createdAt(now).build(),
                RiskRule.builder().projectId(projectId).name("Spec Factor: Test Risk Weight")
                        .category(RuleCategory.TEST).weight(BigDecimal.valueOf(30)).threshold(BigDecimal.ZERO)
                        .severity(Severity.HIGH).enabled(true).version("spec-1.0").createdAt(now).build(),
                RiskRule.builder().projectId(projectId).name("Spec Factor: Performance Risk Weight")
                        .category(RuleCategory.PERFORMANCE).weight(BigDecimal.valueOf(20)).threshold(BigDecimal.valueOf(20))
                        .severity(Severity.MEDIUM).enabled(true).version("spec-1.0").createdAt(now).build(),
                RiskRule.builder().projectId(projectId).name("Spec Factor: Regression Risk Weight")
                        .category(RuleCategory.REGRESSION).weight(BigDecimal.valueOf(15)).threshold(BigDecimal.ZERO)
                        .severity(Severity.MEDIUM).enabled(true).version("spec-1.0").createdAt(now).build()
        );
        return riskRuleRepository.saveAll(defaults);
    }

    @Transactional(readOnly = true)
    public boolean canModifyProjectRules(UserPrincipal principal, UUID projectId) {
        if (principal == null) return false;
        if (principal.getRole() == UserRole.ADMIN || principal.getRole() == UserRole.SECURITY_ANALYST) {
            return true;
        }
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException("Project not found: " + projectId));
        if (project.getOwner() != null && principal.getId().equals(project.getOwner().getId())) {
            return true;
        }
        Optional<ProjectMember> membership = projectMemberRepository.findByProjectIdAndUserId(projectId, principal.getId());
        return membership.isPresent() && membership.get().getRole() == ProjectRole.OWNER;
    }

    @Transactional
    public RiskRule createProjectRule(UserPrincipal principal, UUID projectId, RiskRule input) {
        assertCanModify(principal, projectId);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException("Project not found: " + projectId));

        RiskRule rule = RiskRule.builder()
                .projectId(projectId)
                .name(input.getName() != null ? input.getName().trim() : "Custom Rule")
                .category(input.getCategory() != null ? input.getCategory() : RuleCategory.SECURITY)
                .weight(input.getWeight() != null ? input.getWeight() : BigDecimal.TEN)
                .threshold(input.getThreshold())
                .severity(input.getSeverity() != null ? input.getSeverity() : Severity.MEDIUM)
                .enabled(input.getEnabled() != null ? input.getEnabled() : true)
                .version(input.getVersion() != null && !input.getVersion().isBlank() ? input.getVersion() : "spec-1.0")
                .createdAt(OffsetDateTime.now())
                .build();
        RiskRule saved = riskRuleRepository.save(rule);

        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", saved.getId(),
                "CREATE_RISK_RULE", null, Map.of("projectId", projectId, "name", saved.getName(), "weight", saved.getWeight()));

        notificationService.notifyProjectGroup(
                projectId,
                NotificationType.SECURITY_ALERT,
                "Risk rule added — " + project.getName(),
                String.format("%s added risk rule \"%s\" (%s, weight %s).",
                        principal.getUsername(), saved.getName(), saved.getCategory(), saved.getWeight()),
                "PROJECT",
                projectId,
                "/projects/" + projectId + "?tab=risk-rules",
                true
        );

        return saved;
    }

    @Transactional
    public RiskRule updateProjectRule(
            UserPrincipal principal,
            UUID projectId,
            UUID ruleId,
            String name,
            BigDecimal weight,
            BigDecimal threshold,
            Boolean enabled
    ) {
        assertCanModify(principal, projectId);
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ProjectNotFoundException("Project not found: " + projectId));

        RiskRule rule = riskRuleRepository.findById(ruleId)
                .orElseThrow(() -> new IllegalArgumentException("Risk rule not found: " + ruleId));
        if (!projectId.equals(rule.getProjectId())) {
            throw new IllegalArgumentException("Risk rule does not belong to project: " + projectId);
        }

        BigDecimal oldWeight = rule.getWeight();
        if (name != null && !name.isBlank()) rule.setName(name.trim());
        if (weight != null) rule.setWeight(weight);
        if (threshold != null) rule.setThreshold(threshold);
        if (enabled != null) rule.setEnabled(enabled);

        RiskRule saved = riskRuleRepository.save(rule);

        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", saved.getId(),
                "UPDATE_RISK_RULE", oldWeight,
                Map.of("projectId", projectId, "name", saved.getName(), "weight", saved.getWeight(), "enabled", saved.getEnabled()));

        notificationService.notifyProjectGroup(
                projectId,
                NotificationType.SECURITY_ALERT,
                "Risk rule updated — " + project.getName(),
                String.format("%s updated risk rule \"%s\" (weight %s → %s, enabled: %s).",
                        principal.getUsername(), saved.getName(), oldWeight, saved.getWeight(), saved.getEnabled()),
                "PROJECT",
                projectId,
                "/projects/" + projectId + "?tab=risk-rules",
                true
        );

        return saved;
    }

    @Transactional
    public void deleteProjectRule(UserPrincipal principal, UUID projectId, UUID ruleId) {
        assertCanModify(principal, projectId);
        RiskRule rule = riskRuleRepository.findById(ruleId)
                .orElseThrow(() -> new IllegalArgumentException("Risk rule not found: " + ruleId));
        if (!projectId.equals(rule.getProjectId())) {
            throw new IllegalArgumentException("Risk rule does not belong to project: " + projectId);
        }
        riskRuleRepository.delete(rule);
        auditService.record(principal.getId(), principal.getUsername(), "RISK_RULE", ruleId,
                "DELETE_RISK_RULE", Map.of("projectId", projectId, "name", rule.getName()), null);
    }

    public List<RiskRule> getGlobalTemplates() {
        return riskRuleRepository.findByProjectIdIsNullOrderByCreatedAtAsc();
    }

    private void assertCanModify(UserPrincipal principal, UUID projectId) {
        if (!canModifyProjectRules(principal, projectId)) {
            throw new ProjectAccessDeniedException(
                    "Only the project OWNER or a SECURITY_ANALYST can modify risk rules for this project."
            );
        }
    }
}
