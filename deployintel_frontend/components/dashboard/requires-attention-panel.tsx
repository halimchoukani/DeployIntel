"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, ArrowRight } from "lucide-react";
import type { DeploymentSummary } from "@/lib/api/deployments";

const riskColors: Record<string, { badge: string; border: string; bg: string; dot: string }> = {
  CRITICAL: {
    badge: "bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30",
    border: "border-red-500/30",
    bg: "bg-red-500/5",
    dot: "bg-red-500",
  },
  HIGH: {
    badge: "bg-destructive/10 text-destructive border border-destructive/20",
    border: "border-destructive/20",
    bg: "bg-destructive/5",
    dot: "bg-destructive",
  },
  MEDIUM: {
    badge: "bg-warning/10 text-warning border border-warning/20",
    border: "border-warning/20",
    bg: "bg-warning/5",
    dot: "bg-warning",
  },
  LOW: {
    badge: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20",
    border: "border-emerald-500/20",
    bg: "bg-emerald-500/5",
    dot: "bg-emerald-500",
  },
};

export function RequiresAttentionPanel({ deployments }: { deployments: DeploymentSummary[] }) {
  const flagged = deployments.filter(
    (d) => d.decision === "BLOCK" || d.decision === "MANUAL_REVIEW" || d.decision === "OVERRIDE_BLOCK"
  );

  return (
    <section className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {flagged.length > 0 ? (
            <AlertTriangle className="w-4 h-4 text-warning" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          )}
          <h2 className="text-sm font-semibold text-foreground">Requires Attention</h2>
          {flagged.length > 0 && (
            <span className="text-[10px] font-bold text-destructive bg-destructive/10 border border-destructive/20 px-2 py-0.5 rounded-full">
              {flagged.length} {flagged.length === 1 ? "deployment" : "deployments"}
            </span>
          )}
        </div>
        <Link href="/deployments" className="text-[11px] font-medium text-accent hover:underline">
          View firewall queue
        </Link>
      </div>

      {flagged.length === 0 ? (
        <div className="rounded-xl border border-card-border bg-card px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">All deployment gates are clear</p>
              <p className="text-[11px] text-muted-foreground">No blocked or pending manual-review releases require action right now.</p>
            </div>
          </div>
          <Link href="/deployments" className="text-xs font-semibold text-accent hover:underline shrink-0">
            Run Analysis →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {flagged.slice(0, 4).map((dep) => {
            const level = dep.riskLevel ?? "MEDIUM";
            const colors = riskColors[level] ?? riskColors.MEDIUM;
            return (
              <div
                key={dep.id}
                className={`rounded-xl border ${colors.border} ${colors.bg} p-4 flex flex-col gap-3 hover:shadow-sm transition-shadow`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${colors.badge}`}>
                      <span className={`w-1 h-1 rounded-full ${colors.dot}`} />
                      {level} RISK{dep.riskScore != null ? ` · ${Math.round(Number(dep.riskScore))}` : ""}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {dep.targetCommitSha ? dep.targetCommitSha.slice(0, 7) : dep.environment}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {new Date(dep.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-foreground">
                    {dep.projectName}{" "}
                    <span className="font-mono text-xs text-muted-foreground">
                      {dep.sourceVersionNumber ?? "init"} → {dep.targetVersionNumber ?? "candidate"}
                    </span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                    {dep.decisionReason || `Decision: ${dep.decision}`}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <Link
                    href={`/deployments/${dep.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-ring bg-ring/10 hover:bg-ring/15 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    Review analysis <ArrowRight className="w-3 h-3" />
                  </Link>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">{dep.decision}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
