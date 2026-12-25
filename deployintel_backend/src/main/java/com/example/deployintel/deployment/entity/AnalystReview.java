package com.example.deployintel.deployment.entity;

import com.example.deployintel.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "analyst_reviews")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AnalystReview {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "deployment_id", nullable = false)
    private Deployment deployment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "analyst_id")
    private User analyst;

    @Enumerated(EnumType.STRING)
    @Column(name = "ai_decision", length = 30)
    private DeploymentDecision aiDecision;

    @Enumerated(EnumType.STRING)
    @Column(name = "analyst_decision", nullable = false, length = 30)
    private DeploymentDecision analystDecision;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String reason;

    @Column(name = "is_override", nullable = false)
    @Builder.Default
    private Boolean override = false;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();
}
