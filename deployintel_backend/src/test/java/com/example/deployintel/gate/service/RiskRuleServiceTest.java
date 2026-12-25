package com.example.deployintel.gate.service;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.auth.security.UserPrincipal;
import com.example.deployintel.common.exception.ProjectAccessDeniedException;
import com.example.deployintel.gate.entity.RiskRule;
import com.example.deployintel.gate.entity.RuleCategory;
import com.example.deployintel.gate.repository.RiskRuleRepository;
import com.example.deployintel.notification.service.NotificationService;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.member.entity.ProjectMember;
import com.example.deployintel.project.member.entity.ProjectRole;
import com.example.deployintel.project.member.repository.ProjectMemberRepository;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.user.entity.User;
import com.example.deployintel.user.entity.UserRole;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RiskRuleServiceTest {

    @Mock private RiskRuleRepository riskRuleRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ProjectMemberRepository projectMemberRepository;
    @Mock private AuditService auditService;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private RiskRuleService service;

    @Test
    void developerWhoIsNotOwner_cannotModifyRiskRules() {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID devId = UUID.randomUUID();

        User owner = new User();
        owner.setId(ownerId);
        Project project = Project.builder().id(projectId).name("Payments").owner(owner).build();

        User dev = new User();
        dev.setId(devId);
        ProjectMember member = ProjectMember.create(project, dev, ProjectRole.DEVELOPER);

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(projectMemberRepository.findByProjectIdAndUserId(projectId, devId)).thenReturn(Optional.of(member));

        UserPrincipal principal = new UserPrincipal(devId, "dev@deployintel.io", UserRole.DEVELOPER);
        assertFalse(service.canModifyProjectRules(principal, projectId));
        assertThrows(ProjectAccessDeniedException.class, () ->
                service.updateProjectRule(principal, projectId, UUID.randomUUID(), "X", BigDecimal.TEN, null, true));
    }

    @Test
    void projectOwner_canModifyRiskRules() {
        UUID projectId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        UUID ruleId = UUID.randomUUID();

        User owner = new User();
        owner.setId(ownerId);
        Project project = Project.builder().id(projectId).name("Payments").owner(owner).build();
        RiskRule existing = RiskRule.builder().id(ruleId).projectId(projectId).name("Security").category(RuleCategory.SECURITY).weight(BigDecimal.valueOf(35)).enabled(true).version("spec-1.0").build();

        when(projectRepository.findById(projectId)).thenReturn(Optional.of(project));
        when(riskRuleRepository.findById(ruleId)).thenReturn(Optional.of(existing));
        when(riskRuleRepository.save(any(RiskRule.class))).thenAnswer(inv -> inv.getArgument(0));

        UserPrincipal principal = new UserPrincipal(ownerId, "owner@deployintel.io", UserRole.DEVELOPER);
        assertTrue(service.canModifyProjectRules(principal, projectId));

        RiskRule updated = service.updateProjectRule(principal, projectId, ruleId, null, BigDecimal.valueOf(50), null, true);
        assertEquals(BigDecimal.valueOf(50), updated.getWeight());
        verify(auditService).record(eq(ownerId), eq("owner@deployintel.io"), eq("RISK_RULE"), eq(ruleId), eq("UPDATE_RISK_RULE"), any(), any());
    }

    @Test
    void securityAnalyst_canModifyRiskRulesOnAnyProject() {
        UUID projectId = UUID.randomUUID();
        UserPrincipal analyst = new UserPrincipal(UUID.randomUUID(), "sec@deployintel.io", UserRole.SECURITY_ANALYST);
        assertTrue(service.canModifyProjectRules(analyst, projectId));
    }
}
