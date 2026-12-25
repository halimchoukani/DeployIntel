package com.example.deployintel.deployment.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_analyses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AIAnalysis {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "deployment_id", nullable = false)
    private Deployment deployment;

    @Column(name = "model_name", nullable = false, length = 100)
    private String modelName;

    @Column(name = "prompt_version", nullable = false, length = 30)
    private String promptVersion;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    /** JSON array of {title, severity, detail} objects. */
    @Column(columnDefinition = "TEXT")
    private String problems;

    /** JSON array of strings. */
    @Column(name = "possible_causes", columnDefinition = "TEXT")
    private String possibleCauses;

    /** JSON array of strings. */
    @Column(columnDefinition = "TEXT")
    private String recommendations;

    @Column(precision = 5, scale = 4)
    private BigDecimal confidence;

    @Column(name = "processing_time_ms")
    private Long processingTimeMs;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();
}
