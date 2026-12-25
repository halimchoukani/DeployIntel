"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Tag, History, Sliders, ArrowUpRight } from "lucide-react";

interface ProjectKpisProps {
  projectId: string;
  latestRiskScore: number | null;
  latestRiskLevel: string | null;
  allowedCount: number;
  blockedCount: number;
  totalDeployments: number;
  releasesCount: number;
  testRunsCount: number;
  activeRulesCount: number;
}

export function ProjectKpis({
  projectId,
  latestRiskScore,
  latestRiskLevel,
  allowedCount,
  blockedCount,
  totalDeployments,
  releasesCount,
  testRunsCount,
  activeRulesCount,
}: ProjectKpisProps) {
  const approvalRate = totalDeployments > 0 ? `${Math.round((allowedCount / totalDeployments) * 100)}%` : "—";

  const riskBadge =
    latestRiskLevel === "CRITICAL"
      ? "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20"
      : latestRiskLevel === "HIGH"
      ? "text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20"
      : latestRiskLevel === "MEDIUM"
      ? "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20"
      : latestRiskLevel === "LOW"
      ? "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20"
      : "text-muted-foreground bg-muted border-card-border";

  const barColor =
    latestRiskScore === null
      ? "bg-muted"
      : latestRiskScore > 80
      ? "bg-red-500"
      : latestRiskScore > 60
      ? "bg-orange-500"
      : latestRiskScore > 30
      ? "bg-amber-500"
      : "bg-emerald-500";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* 1. Latest Risk Score */}
      <div className="bg-card rounded-2xl border border-card-border p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Latest Risk Score</p>
            <div className="flex items-baseline gap-1.5 mt-1.5">
              <span className="text-3xl font-extrabold text-foreground tracking-tight">
                {latestRiskScore !== null ? Math.round(latestRiskScore) : "—"}
              </span>
              {latestRiskScore !== null && <span className="text-xs font-semibold text-muted-foreground">/ 100</span>}
            </div>
          </div>
          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${riskBadge}`}>
            {latestRiskLevel ?? "NO SCAN"}
          </span>
        </div>

        <div className="mt-4">
          <div className="w-full bg-muted h-1.5 rounded-full overflow-hidden border border-card-border">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${latestRiskScore !== null ? Math.min(100, Math.max(0, latestRiskScore)) : 0}%` }}
            />
          </div>
          <p className="text-[11px] text-muted-foreground mt-2">
            {latestRiskScore !== null ? "Higher score = higher risk (threshold 60)" : "Run a deployment analysis to score"}
          </p>
        </div>
      </div>

      {/* 2. Gate Approval Rate */}
      <div className="bg-card rounded-2xl border border-card-border p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Approval Rate</p>
            <p className="text-3xl font-extrabold text-foreground tracking-tight mt-1.5">{approvalRate}</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-success/10 text-success border border-success/20 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4 pt-2 border-t border-card-border flex items-center justify-between text-[11px]">
          <span className="text-success font-medium">{allowedCount} Allowed</span>
          <span className="text-destructive font-medium">{blockedCount} Blocked</span>
          <span className="text-muted-foreground">{totalDeployments} Total</span>
        </div>
      </div>

      {/* 3. Releases & Tests */}
      <div className="bg-card rounded-2xl border border-card-border p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Releases</p>
            <p className="text-3xl font-extrabold text-foreground tracking-tight mt-1.5">{releasesCount}</p>
          </div>
          <div className="w-8 h-8 rounded-xl bg-accent/10 text-accent border border-accent/20 flex items-center justify-center">
            <Tag className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4 pt-2 border-t border-card-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <History className="w-3 h-3" /> {testRunsCount} test run(s)
          </span>
          <span>Recorded history</span>
        </div>
      </div>

      {/* 4. Active Risk Rules */}
      <div className="bg-card rounded-2xl border border-card-border p-5 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Active Risk Rules</p>
            <div className="flex items-baseline gap-1.5 mt-1.5">
              <span className="text-3xl font-extrabold text-foreground tracking-tight">{activeRulesCount}</span>
              <span className="text-xs font-semibold text-muted-foreground">enforcing</span>
            </div>
          </div>
          <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20 flex items-center justify-center">
            <Sliders className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4 pt-2 border-t border-card-border flex items-center justify-between text-[11px]">
          <span className="text-muted-foreground">BR12 configurable</span>
          <Link href={`/projects/${projectId}?tab=risk-rules`} className="text-accent font-semibold hover:underline inline-flex items-center gap-0.5">
            Configure <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
