package com.example.deployintel.deployment.entity;

import com.example.deployintel.gate.entity.RiskLevel;
import com.example.deployintel.project.entity.Project;
import com.example.deployintel.release.entity.Release;
import com.example.deployintel.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "deployments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Deployment {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "project_id", nullable = false)
    private Project project;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "release_id")
    private Release release;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_version_id")
    private Release sourceVersion;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "target_version_id")
    private Release targetVersion;

    @Column(length = 50)
    @Builder.Default
    private String environment = "DEVELOPMENT";

    @Column(length = 50)
    @Builder.Default
    private String status = "COMPLETED";

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private DeploymentDecision decision;

    @Column(name = "risk_score", precision = 5, scale = 2)
    private BigDecimal riskScore;

    @Enumerated(EnumType.STRING)
    @Column(name = "risk_level", length = 20)
    private RiskLevel riskLevel;

    @Column(name = "decision_reason", columnDefinition = "TEXT")
    private String decisionReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @Column(length = 50)
    private String version;

    @Column(name = "commit_sha", length = 100)
    private String commitSha;

    @Column(length = 150)
    private String branch;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "started_at")
    private OffsetDateTime startedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;
}

