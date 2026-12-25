package com.example.deployintel.deployment.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "version_diffs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VersionDiff {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "deployment_id", nullable = false)
    private Deployment deployment;

    @Column(name = "files_added", nullable = false)
    @Builder.Default
    private Integer filesAdded = 0;

    @Column(name = "files_deleted", nullable = false)
    @Builder.Default
    private Integer filesDeleted = 0;

    @Column(name = "files_modified", nullable = false)
    @Builder.Default
    private Integer filesModified = 0;

    @Column(name = "lines_added", nullable = false)
    @Builder.Default
    private Integer linesAdded = 0;

    @Column(name = "lines_deleted", nullable = false)
    @Builder.Default
    private Integer linesDeleted = 0;

    /** JSON array of changed module names. */
    @Column(name = "changed_modules", columnDefinition = "TEXT")
    private String changedModules;

    /** JSON array of sensitive module names touched. */
    @Column(name = "sensitive_modules", columnDefinition = "TEXT")
    private String sensitiveModules;

    /** JSON array of changed file paths. */
    @Column(name = "changed_files", columnDefinition = "TEXT")
    private String changedFiles;

    @Column(name = "diff_summary", columnDefinition = "TEXT")
    private String diffSummary;

    @Column(name = "created_at", nullable = false)
    @Builder.Default
    private OffsetDateTime createdAt = OffsetDateTime.now();
}
