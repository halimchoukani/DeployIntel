"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  FolderGit2,
  AlertTriangle,
  Sparkles,
  History,
  ArrowRight,
  Sliders,
  Plus,
} from "lucide-react";
import { useProjects } from "@/hooks/use-projects";
import {
  useDeployments,
  useDeploymentKpis,
  useRecentAiAnalyses,
  useRiskRules,
  useAuditLogs,
} from "@/hooks/use-deployments";
import { StatCard } from "@/components/dashboard/stat-card";
import type { DeploymentSummary, RiskLevel } from "@/lib/api/deployments";

function riskColor(level: RiskLevel | null | undefined): string {
  switch (level) {
    case "CRITICAL":
      return "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20";
    case "HIGH":
      return "text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/20";
    case "MEDIUM":
      return "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20";
    case "LOW":
      return "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
    default:
      return "text-muted-foreground bg-muted border-card-border";
  }
}

export default function OverviewPage() {
  const { data: projects = [], isLoading: loadingProjects } = useProjects();
  const { data: deployments = [], isLoading: loadingDeployments } = useDeployments();
  const { data: kpis } = useDeploymentKpis();
  const { data: analyses = [] } = useRecentAiAnalyses();
  const { data: rules = [] } = useRiskRules();
  const { data: auditLogs = [] } = useAuditLogs();

  const total = kpis?.totalDeployments ?? deployments.length;
  const allowed = kpis?.allowedDeployments ?? 0;
  const blocked = kpis?.blockedDeployments ?? 0;
  const review = kpis?.manualReviewDeployments ?? 0;
  const avgRisk = Number(kpis?.averageRiskScore ?? 0);
  const blockRate = total > 0 ? Math.round((blocked / total) * 100) : 0;
  const activeRules = rules.filter((r) => r.enabled).length;

  const allowPct = total > 0 ? (allowed / total) * 100 : 0;
  const reviewPct = total > 0 ? (review / total) * 100 : 0;
  const blockPct = total > 0 ? (blocked / total) * 100 : 0;

  const levelCounts: Record<RiskLevel, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
  for (const d of deployments) {
    if (d.riskLevel) levelCounts[d.riskLevel] += 1;
  }

  const latestByProject = new Map<string, DeploymentSummary>();
  for (const d of deployments) {
    if (!latestByProject.has(d.projectId)) {
      latestByProject.set(d.projectId, d);
    }
  }

  const isLoading = loadingProjects || loadingDeployments;

  return (
    <div className="px-6 py-6 max-w-[1400px] space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
              Intelligence Before Deployment
            </span>
          </div>
          <h1 className="text-3xl font-bold text-foreground leading-tight">Platform Overview</h1>
          <p className="text-sm text-muted-foreground mt-1">
            High-level posture of your managed projects, firewall verdicts, risk distribution, and AI signals.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/projects/new"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-foreground border border-card-border bg-card hover:bg-muted px-3 py-2 rounded-lg transition-colors"
          >
            <FolderGit2 className="w-3.5 h-3.5" /> New Project
          </Link>
          <Link
            href="/deployments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#5850ec] hover:bg-[#4d44e7] px-3 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> New Analysis
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatCard label="Projects" value={projects.length} subtitle="Monitored apps" />
        <StatCard label="Total Analyses" value={total} subtitle="Firewall runs" />
        <StatCard
          label="Allowed"
          value={allowed}
          subtitle={total > 0 ? `${Math.round(allowPct)}% pass rate` : "No runs yet"}
          badge={{ label: "Safe", color: "green" }}
        />
        <StatCard
          label="Blocked"
          value={blocked}
          subtitle={`${blockRate}% block rate`}
          badge={blocked > 0 ? { label: "Tripped", color: "red" } : undefined}
        />
        <StatCard
          label="Avg Risk Score"
          value={`${avgRisk.toFixed(1)}`}
          subtitle={avgRisk <= 30 ? "LOW zone" : avgRisk <= 60 ? "MEDIUM zone" : "HIGH/CRITICAL"}
        />
        <StatCard
          label="Active Rules"
          value={activeRules}
          subtitle={`${kpis?.totalOverrides ?? 0} override(s)`}
        />
      </div>

      {/* Decision Breakdown & Risk Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#5850ec]" /> Firewall Decision Breakdown
            </h2>
            <Link href="/deployments" className="text-xs font-medium text-accent hover:underline">
              View all
            </Link>
          </div>

          {total === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No firewall decisions recorded yet. Run your first deployment analysis.
            </p>
          ) : (
            <>
              <div className="h-3.5 w-full rounded-full bg-muted overflow-hidden flex">
                {allowPct > 0 && (
                  <div className="bg-emerald-500 h-full transition-all" style={{ width: `${allowPct}%` }} />
                )}
                {reviewPct > 0 && (
                  <div className="bg-amber-500 h-full transition-all" style={{ width: `${reviewPct}%` }} />
                )}
                {blockPct > 0 && (
                  <div className="bg-red-500 h-full transition-all" style={{ width: `${blockPct}%` }} />
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3">
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">{allowed}</div>
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground mt-0.5">Allow</div>
                </div>
                <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3">
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400">{review}</div>
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground mt-0.5">Review</div>
                </div>
                <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3">
                  <div className="text-xl font-bold text-red-600 dark:text-red-400">{blocked}</div>
                  <div className="text-[10px] font-semibold uppercase text-muted-foreground mt-0.5">Block</div>
                </div>
              </div>
            </>
          )}
        </section>

        <section className="bg-card border border-card-border rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Risk Level Distribution
            </h2>
            <Link href="/analyses" className="text-xs font-medium text-accent hover:underline flex items-center gap-1">
              <Sliders className="w-3 h-3" /> Rules
            </Link>
          </div>

          <div className="space-y-3">
            {(
              [
                { level: "LOW" as RiskLevel, range: "0–30", bar: "bg-emerald-500" },
                { level: "MEDIUM" as RiskLevel, range: "31–60", bar: "bg-amber-500" },
                { level: "HIGH" as RiskLevel, range: "61–80", bar: "bg-orange-500" },
                { level: "CRITICAL" as RiskLevel, range: "81–100", bar: "bg-red-500" },
              ]
            ).map((row) => {
              const count = levelCounts[row.level];
              const pct = deployments.length > 0 ? Math.round((count / deployments.length) * 100) : 0;
              return (
                <div key={row.level} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">
                      {row.level} <span className="font-normal text-muted-foreground">({row.range})</span>
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${row.bar} transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Projects Health Grid */}
      <section className="bg-card border border-card-border rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <FolderGit2 className="w-4 h-4 text-[#5850ec]" /> Monitored Projects Health
          </h2>
          <Link href="/projects" className="text-xs font-medium text-accent hover:underline flex items-center gap-1">
            Manage projects <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {isLoading ? (
          <p className="text-xs text-muted-foreground py-6 text-center">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="border border-dashed border-card-border rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">No projects connected yet</p>
            <p className="text-xs text-muted-foreground">Add a GitHub repository or create a project manually to start monitoring releases.</p>
            <Link
              href="/projects/new"
              className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add First Project
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projects.slice(0, 6).map((p) => {
              const latest = latestByProject.get(p.id);
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="rounded-xl border border-card-border bg-background hover:bg-muted/40 p-4 space-y-2 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">{p.name}</p>
                      <p className="text-[11px] text-muted-foreground truncate">{p.language || "Multi-lang"} &middot; {p.defaultBranch}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${riskColor(latest?.riskLevel)}`}>
                      {latest?.riskScore != null ? `${Math.round(Number(latest.riskScore))} ${latest.riskLevel}` : "No scan"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 border-t border-card-border">
                    <span>{latest ? `${latest.sourceVersionNumber ?? "init"} → ${latest.targetVersionNumber ?? "—"}` : "No deployments"}</span>
                    <span className="font-semibold text-foreground">{latest?.decision ?? p.status}</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom: AI Signals & Recent Audit */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-card border border-card-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#5850ec]" /> Latest AI Analyses
            </h2>
            <Link href="/analyses" className="text-xs font-medium text-accent hover:underline">
              Open hub
            </Link>
          </div>
          {analyses.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No AI analyses generated yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {analyses.slice(0, 4).map((a) => (
                <li key={a.id} className="rounded-lg border border-card-border p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span className="font-mono text-[10px]">{a.modelName}</span>
                    <span>{Math.round(Number(a.confidence ?? 0) * 100)}% confidence</span>
                  </div>
                  <p className="text-foreground line-clamp-2">{a.summary}</p>
                  <Link href={`/deployments/${a.deploymentId}`} className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline">
                    Inspect analysis <ArrowRight className="w-3 h-3" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-card border border-card-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <History className="w-4 h-4 text-[#5850ec]" /> Recent Audit Activity
            </h2>
            <Link href="/history" className="text-xs font-medium text-accent hover:underline">
              Full log
            </Link>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No audit entries recorded yet.</p>
          ) : (
            <ul className="divide-y divide-card-border">
              {auditLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-bold text-foreground">{log.action}</span>
                    <span className="text-muted-foreground ml-2 truncate">{log.userEmail ?? "system"}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
