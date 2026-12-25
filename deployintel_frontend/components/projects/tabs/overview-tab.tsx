"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle2, AlertTriangle, Ban, Clock, ArrowRight, Sliders, Play, Tag } from "lucide-react";
import type { Project } from "@/lib/api/project";
import type { Release } from "@/lib/api/releases";
import type { DeploymentSummary, RiskRuleItem } from "@/lib/api/deployments";
import type { TestRunHistoryItem } from "@/lib/api/gate";

interface OverviewTabProps {
  project: Project;
  deployments: DeploymentSummary[];
  releases: Release[];
  testRuns: TestRunHistoryItem[];
  riskRules: RiskRuleItem[];
  onNavigateToTab: (tab: string) => void;
  onTriggerGateCheck: () => void;
}

export function OverviewTab({
  project,
  deployments,
  releases,
  testRuns,
  riskRules,
  onNavigateToTab,
  onTriggerGateCheck,
}: OverviewTabProps) {
  const latest = deployments[0];
  const latestByEnv = (env: "PRODUCTION" | "STAGING" | "DEVELOPMENT") => {
    const dep = deployments.find((d) => d.environment?.toUpperCase() === env);
    const rel = releases.find((r) => r.environment === env);
    return { dep, rel };
  };

  const envCards: { key: "PRODUCTION" | "STAGING" | "DEVELOPMENT"; label: string; dot: string }[] = [
    { key: "PRODUCTION", label: "Production", dot: "bg-emerald-500" },
    { key: "STAGING", label: "Staging", dot: "bg-blue-500" },
    { key: "DEVELOPMENT", label: "Development", dot: "bg-violet-500" },
  ];

  const activeRules = riskRules.filter((r) => r.enabled);
  const recentTests = testRuns.slice(0, 5);

  const isBlocked = latest?.decision === "BLOCK" || latest?.decision === "OVERRIDE_BLOCK";
  const isReview = latest?.decision === "MANUAL_REVIEW";

  return (
    <div className="space-y-6">
      {/* 1. Latest Deployment Firewall Pipeline */}
      <div className="bg-card rounded-2xl border border-card-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${latest ? (isBlocked ? "bg-red-500" : isReview ? "bg-amber-500" : "bg-emerald-500") : "bg-muted-foreground"}`} />
              <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                Latest Firewall Evaluation
              </h3>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {latest
                ? `${latest.sourceVersionNumber ?? "initial"} → ${latest.targetVersionNumber ?? "candidate"} on ${latest.environment} · ${new Date(latest.createdAt).toLocaleString()}`
                : `No deployment analyses recorded yet for ${project.name}.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTriggerGateCheck}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground bg-muted hover:bg-muted/80 border border-card-border px-3 py-2 rounded-xl transition-colors"
            >
              <Play className="w-3.5 h-3.5" /> Run Semgrep / k6 Gate
            </button>
            <Link
              href={latest ? `/deployments/${latest.id}` : "/deployments"}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent bg-accent/10 hover:bg-accent/15 border border-accent/20 px-3 py-2 rounded-xl transition-colors"
            >
              {latest ? "Inspect Analysis" : "New Deployment Analysis"}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {latest ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <StageCard
              step="Step 1 · Diff"
              title="Version Comparison"
              subtitle={`${latest.sourceVersionNumber ?? "init"} → ${latest.targetVersionNumber ?? "head"}`}
              state="done"
            />
            <StageCard
              step="Step 2 · Risk"
              title="Deterministic Score"
              subtitle={latest.riskScore != null ? `${Math.round(Number(latest.riskScore))}/100 (${latest.riskLevel})` : "Pending"}
              state={latest.riskScore == null ? "pending" : isBlocked ? "blocked" : isReview ? "warn" : "done"}
            />
            <StageCard
              step="Step 3 · AI"
              title="Structured Explanation"
              subtitle={latest.decision ? "Advisory generated" : "Pending"}
              state={latest.decision ? "done" : "pending"}
            />
            <StageCard
              step="Verdict"
              title={latest.decision ?? latest.status}
              subtitle={latest.reviewedByEmail ? `Reviewed by ${latest.reviewedByEmail}` : "Automated firewall"}
              state={!latest.decision ? "pending" : isBlocked ? "blocked" : isReview ? "warn" : "done"}
            />
          </div>
        ) : (
          <div className="border border-dashed border-card-border rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">No firewall evaluation yet</p>
            <p className="text-xs text-muted-foreground">
              Add two releases (e.g. V1.1.1 and V1.1.2) and create a deployment analysis to run Diff → Risk Score → AI Analysis.
            </p>
          </div>
        )}
      </div>

      {/* 2. Environments Topology (real releases + deployments) */}
      <div className="bg-card rounded-2xl border border-card-border p-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-sm font-bold text-foreground">Environment Status</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Latest recorded release and firewall verdict per environment</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateToTab("deployments")}
            className="text-xs font-semibold text-accent hover:underline"
          >
            All Deployments →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {envCards.map((env) => {
            const { dep, rel } = latestByEnv(env.key);
            return (
              <div key={env.key} className="border border-card-border rounded-xl p-4 bg-muted/30 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full ${env.dot}`} />
                    <span className="text-xs font-bold text-foreground">{env.label}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-muted-foreground bg-card border border-card-border px-2 py-0.5 rounded-full">
                    {dep?.decision ?? rel?.status ?? "Idle"}
                  </span>
                </div>

                {dep || rel ? (
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Version</span>
                      <span className="font-mono font-semibold text-foreground">
                        {dep?.targetVersionNumber ?? rel?.versionNumber ?? "—"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Commit</span>
                      <span className="font-mono text-muted-foreground">
                        {(dep?.targetCommitSha ?? rel?.commitSha ?? "—").slice(0, 7)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Risk Score</span>
                      <span className="font-semibold text-foreground">
                        {dep?.riskScore != null ? `${Math.round(Number(dep.riskScore))} (${dep.riskLevel})` : "Not scored"}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground py-2">No release deployed to {env.label.toLowerCase()} yet.</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Two columns: Recent Test Runs & Enforced Risk Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card rounded-2xl border border-card-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground">Recent Test Runs</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Recorded Semgrep, k6, and test executions</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab("test-history")}
              className="text-xs font-semibold text-accent hover:underline"
            >
              History →
            </button>
          </div>

          {recentTests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-card-border p-6 text-center space-y-1.5">
              <Tag className="w-5 h-5 text-muted-foreground mx-auto" />
              <p className="text-xs font-semibold text-foreground">No test runs yet</p>
              <p className="text-[11px] text-muted-foreground">Trigger a gate check to capture security and performance telemetry.</p>
            </div>
          ) : (
            <ul className="divide-y divide-card-border">
              {recentTests.map((t) => (
                <li key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-semibold text-foreground">{t.type}</span>
                    <span className="text-muted-foreground ml-2">
                      {t.passedTests}/{t.totalTests} passed
                    </span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === "PASSED"
                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                        : t.status === "FAILED"
                        ? "bg-red-500/15 text-red-600 dark:text-red-400"
                        : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {t.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-card rounded-2xl border border-card-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#5850ec]" /> Enforced Risk Rules
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">Active weights used by the deterministic Risk Engine</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateToTab("risk-rules")}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Configure →
            </button>
          </div>

          {activeRules.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">Default weights active: Security 35%, Tests 30%, Performance 20%, Regression 15%.</p>
          ) : (
            <ul className="space-y-2.5">
              {activeRules.slice(0, 6).map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-muted/40 border border-card-border text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground truncate">{r.name}</p>
                    <p className="text-[10px] text-muted-foreground">{r.category} · {r.version}</p>
                  </div>
                  <span className="font-mono font-bold text-foreground shrink-0">{r.weight}%</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function StageCard({
  step,
  title,
  subtitle,
  state,
}: {
  step: string;
  title: string;
  subtitle: string;
  state: "done" | "warn" | "blocked" | "pending";
}) {
  const styles = {
    done: { box: "bg-muted/40 border-card-border", badge: "text-success bg-success/10 border-success/20", icon: <CheckCircle2 className="w-3 h-3" />, label: "Done" },
    warn: { box: "bg-amber-500/5 border-amber-500/30", badge: "text-amber-600 dark:text-amber-400 bg-amber-500/15 border-amber-500/30", icon: <AlertTriangle className="w-3 h-3" />, label: "Review" },
    blocked: { box: "bg-red-500/5 border-red-500/30", badge: "text-red-600 dark:text-red-400 bg-red-500/15 border-red-500/30", icon: <Ban className="w-3 h-3" />, label: "Blocked" },
    pending: { box: "bg-muted/30 border-card-border", badge: "text-muted-foreground bg-muted border-card-border", icon: <Clock className="w-3 h-3" />, label: "Pending" },
  }[state];

  return (
    <div className={`border rounded-xl p-3.5 ${styles.box}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[10px] font-bold text-muted-foreground uppercase">{step}</span>
        <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${styles.badge}`}>
          {styles.icon} {styles.label}
        </span>
      </div>
      <p className="text-xs font-bold text-foreground">{title}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{subtitle}</p>
    </div>
  );
}
