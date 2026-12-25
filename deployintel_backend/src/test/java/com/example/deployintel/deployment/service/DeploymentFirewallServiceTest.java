package com.example.deployintel.deployment.service;

import com.example.deployintel.audit.service.AuditService;
import com.example.deployintel.common.exception.InvalidDeploymentException;
import com.example.deployintel.deployment.dto.AnalystReviewResponse;
import com.example.deployintel.deployment.entity.AnalystReview;
import com.example.deployintel.deployment.entity.Deployment;
import com.example.deployintel.deployment.entity.DeploymentDecision;
import com.example.deployintel.deployment.repository.*;
import com.example.deployintel.gate.repository.PerformanceMetricRepository;
import com.example.deployintel.gate.repository.RiskAssessmentRepository;
import com.example.deployintel.gate.repository.SecurityFindingRepository;
import com.example.deployintel.gate.repository.TestRunRepository;
import com.example.deployintel.notification.service.NotificationService;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.project.repository.ProjectRepository;
import com.example.deployintel.release.repository.ReleaseRepository;
import com.example.deployintel.user.entity.User;
import com.example.deployintel.user.entity.UserRole;
import com.example.deployintel.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DeploymentFirewallServiceTest {

    @Mock private DeploymentRepository deploymentRepository;
    @Mock private ProjectRepository projectRepository;
    @Mock private ReleaseRepository releaseRepository;
    @Mock private UserRepository userRepository;
    @Mock private VersionDiffRepository versionDiffRepository;
    @Mock private AIAnalysisRepository aiAnalysisRepository;
    @Mock private AnalystReviewRepository analystReviewRepository;
    @Mock private RiskAssessmentRepository riskAssessmentRepository;
    @Mock private TestRunRepository testRunRepository;
    @Mock private SecurityFindingRepository securityFindingRepository;
    @Mock private PerformanceMetricRepository performanceMetricRepository;
    @Mock private VersionDiffService versionDiffService;
    @Mock private DeploymentRiskEngineService riskEngineService;
    @Mock private StructuredAiAnalyzerService aiAnalyzerService;
    @Mock private AuditService auditService;
    @Mock private NotificationService notificationService;

    @InjectMocks
    private DeploymentFirewallService service;

    @Test
    void overrideWithoutReason_isRejected_BR10() {
        UUID depId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        User analyst = new User();
        analyst.setId(userId);
        analyst.setEmail("sec@deployintel.io");
        analyst.setRole(UserRole.SECURITY_ANALYST);

        Deployment dep = Deployment.builder()
                .id(depId)
                .project(Project.builder().id(UUID.randomUUID()).name("Demo").build())
                .decision(DeploymentDecision.BLOCK)
                .build();

        when(deploymentRepository.findById(depId)).thenReturn(Optional.of(dep));
        when(userRepository.findById(userId)).thenReturn(Optional.of(analyst));

        assertThrows(InvalidDeploymentException.class, () ->
                service.reviewDeployment(depId, DeploymentDecision.OVERRIDE_ALLOW, "  ", true, userId));
    }

    @Test
    void developerCannotOverride_BR10_RBAC() {
        UUID depId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        User dev = new User();
        dev.setId(userId);
        dev.setEmail("dev@deployintel.io");
        dev.setRole(UserRole.DEVELOPER);

        Deployment dep = Deployment.builder()
                .id(depId)
                .project(Project.builder().id(UUID.randomUUID()).name("Demo").build())
                .decision(DeploymentDecision.BLOCK)
                .build();

        when(deploymentRepository.findById(depId)).thenReturn(Optional.of(dep));
        when(userRepository.findById(userId)).thenReturn(Optional.of(dev));

        assertThrows(AccessDeniedException.class, () ->
                service.reviewDeployment(depId, DeploymentDecision.OVERRIDE_ALLOW, "Emergency hotfix", true, userId));
    }

    @Test
    void securityAnalystOverride_recordsReviewAndAuditLog() {
        UUID depId = UUID.randomUUID();
        UUID userId = UUID.randomUUID();
        User analyst = new User();
        analyst.setId(userId);
        analyst.setEmail("sec@deployintel.io");
        analyst.setRole(UserRole.SECURITY_ANALYST);

        Deployment dep = Deployment.builder()
                .id(depId)
                .project(Project.builder().id(UUID.randomUUID()).name("Demo").build())
                .decision(DeploymentDecision.BLOCK)
                .version("1.1.2")
                .build();

        when(deploymentRepository.findById(depId)).thenReturn(Optional.of(dep));
        when(userRepository.findById(userId)).thenReturn(Optional.of(analyst));
        when(analystReviewRepository.save(any(AnalystReview.class))).thenAnswer(inv -> {
            AnalystReview r = inv.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });

        AnalystReviewResponse resp = service.reviewDeployment(
                depId, DeploymentDecision.OVERRIDE_ALLOW, "Approved after compensating WAF control", true, userId
        );

        assertTrue(resp.override());
        assertEquals(DeploymentDecision.BLOCK, resp.aiDecision());
        assertEquals(DeploymentDecision.OVERRIDE_ALLOW, resp.analystDecision());
        assertEquals("APPROVED", dep.getStatus());
        verify(auditService).record(eq(userId), eq("sec@deployintel.io"), eq("DEPLOYMENT"), eq(depId),
                eq("OVERRIDE_DECISION"), eq(DeploymentDecision.BLOCK), any());
    }
}
