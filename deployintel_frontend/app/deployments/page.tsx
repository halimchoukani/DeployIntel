"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, Plus, ArrowRight, AlertTriangle, CheckCircle2, Ban, Clock, X } from "lucide-react";
import { useDeployments, useDeploymentKpis, useCreateDeployment } from "@/hooks/use-deployments";
import { useProjects } from "@/hooks/use-projects";
import { useReleases } from "@/hooks/use-releases";
import { analyzeDeployment, type DeploymentDecision, type RiskLevel } from "@/lib/api/deployments";

function decisionBadge(decision: DeploymentDecision | null) {
  switch (decision) {
    case "ALLOW":
    case "OVERRIDE_ALLOW":
      return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30";
    case "BLOCK":
    case "OVERRIDE_BLOCK":
      return "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30";
    case "MANUAL_REVIEW":
      return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30";
    default:
      return "bg-muted text-muted-foreground border-card-border";
  }
}

function levelColor(level: RiskLevel | null) {
  switch (level) {
    case "CRITICAL": return "text-red-600 dark:text-red-400";
    case "HIGH": return "text-orange-600 dark:text-orange-400";
    case "MEDIUM": return "text-amber-600 dark:text-amber-400";
    case "LOW": return "text-emerald-600 dark:text-emerald-400";
    default: return "text-muted-foreground";
  }
}

export default function DeploymentsPage() {
  const { data: deployments = [], isLoading } = useDeployments();
  const { data: kpis } = useDeploymentKpis();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-[#5850ec]" /> Deployment Firewall
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Compare versions, calculate deterministic Risk Score, review AI explanations, and enforce ALLOW / BLOCK decisions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#5850ec] hover:bg-[#4d44e7] text-white text-sm font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> New Deployment Analysis
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard label="Total Analyses" value={kpis?.totalDeployments ?? 0} icon={<Clock className="w-4 h-4 text-[#5850ec]" />} />
        <KpiCard label="Allowed" value={kpis?.allowedDeployments ?? 0} icon={<CheckCircle2 className="w-4 h-4 text-emerald-500" />} />
        <KpiCard label="Blocked" value={kpis?.blockedDeployments ?? 0} icon={<Ban className="w-4 h-4 text-red-500" />} />
        <KpiCard label="Manual Review" value={kpis?.manualReviewDeployments ?? 0} icon={<AlertTriangle className="w-4 h-4 text-amber-500" />} />
        <KpiCard label="Avg Risk Score" value={`${kpis?.averageRiskScore ?? 0}/100`} icon={<ShieldCheck className="w-4 h-4 text-indigo-500" />} />
      </div>

      {/* Deployments table */}
      <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Loading deployments...</div>
        ) : deployments.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">No deployment analyses yet</p>
            <p className="text-xs text-muted-foreground">Create your first deployment analysis by selecting a source and candidate version.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-card-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Project</th>
                  <th className="px-4 py-3 text-left font-semibold">Comparison</th>
                  <th className="px-4 py-3 text-left font-semibold">Environment</th>
                  <th className="px-4 py-3 text-left font-semibold">Risk Score</th>
                  <th className="px-4 py-3 text-left font-semibold">Decision</th>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {deployments.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3 font-semibold text-foreground">{d.projectName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-foreground">
                      {d.sourceVersionNumber ?? "initial"} → {d.targetVersionNumber ?? "candidate"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{d.environment}</td>
                    <td className={`px-4 py-3 font-bold text-xs ${levelColor(d.riskLevel)}`}>
                      {d.riskScore != null ? `${Number(d.riskScore).toFixed(1)} (${d.riskLevel})` : "Pending"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${decisionBadge(d.decision)}`}>
                        {d.decision ?? d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {new Date(d.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/deployments/${d.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#5850ec] hover:underline"
                      >
                        Inspect <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isModalOpen && <CreateDeploymentModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}

function KpiCard({ label, value, icon }: { label: string; value: number | string; icon: React.ReactNode }) {
  return (
    <div className="bg-card border border-card-border rounded-2xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {icon}
      </div>
      <div className="text-2xl font-extrabold text-foreground">{value}</div>
    </div>
  );
}

function CreateDeploymentModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { data: projects = [] } = useProjects();
  const [projectId, setProjectId] = useState("");
  const { data: releases = [] } = useReleases(projectId);
  const [sourceVersionId, setSourceVersionId] = useState("");
  const [targetVersionId, setTargetVersionId] = useState("");
  const [environment, setEnvironment] = useState("PRODUCTION");
  const [runImmediately, setRunImmediately] = useState(true);
  const [scenario, setScenario] = useState<"NONE" | "HIGH_RISK" | "LOW_RISK">("NONE");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const createMutation = useCreateDeployment();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!projectId || !sourceVersionId || !targetVersionId) {
      setError("Please select a project, source version, and candidate version.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createMutation.mutateAsync({
        projectId,
        sourceVersionId,
        targetVersionId,
        environment,
      });
      if (runImmediately) {
        const payload =
          scenario === "HIGH_RISK"
            ? {
                totalTests: 196,
                failedTests: 4,
                criticalSecurityFindings: 0,
                highSecurityFindings: 1,
                performanceChangePercent: 35,
                changedModules: ["authentication", "payment"],
              }
            : scenario === "LOW_RISK"
            ? {
                totalTests: 196,
                failedTests: 0,
                criticalSecurityFindings: 0,
                highSecurityFindings: 0,
                performanceChangePercent: 5,
                changedModules: ["ui"],
              }
            : undefined;
        await analyzeDeployment(created.id, payload);
      }
      onClose();
      router.push(`/deployments/${created.id}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create deployment analysis");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="bg-card text-foreground border border-card-border rounded-2xl shadow-2xl w-full max-w-lg p-6 space-y-4"
      >
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">New Deployment Analysis</h2>
            <p className="text-xs text-muted-foreground">Select source (current) and candidate versions to evaluate.</p>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-muted text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="text-xs font-semibold text-foreground block mb-1">Project</label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setSourceVersionId("");
                setTargetVersionId("");
              }}
              className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground"
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Source Version</label>
              <select
                value={sourceVersionId}
                onChange={(e) => setSourceVersionId(e.target.value)}
                disabled={!projectId}
                className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground disabled:opacity-50"
              >
                <option value="">Select current...</option>
                {releases.map((r) => (
                  <option key={r.id} value={r.id}>{r.versionNumber} ({r.environment})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Candidate Version</label>
              <select
                value={targetVersionId}
                onChange={(e) => setTargetVersionId(e.target.value)}
                disabled={!projectId}
                className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground disabled:opacity-50"
              >
                <option value="">Select candidate...</option>
                {releases.map((r) => (
                  <option key={r.id} value={r.id}>{r.versionNumber} ({r.environment})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Target Environment</label>
              <select
                value={environment}
                onChange={(e) => setEnvironment(e.target.value)}
                className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="DEVELOPMENT">DEVELOPMENT</option>
                <option value="STAGING">STAGING</option>
                <option value="PRODUCTION">PRODUCTION</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-foreground block mb-1">Evaluation Mode</label>
              <select
                value={scenario}
                onChange={(e) => setScenario(e.target.value as "NONE" | "HIGH_RISK" | "LOW_RISK")}
                className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground"
              >
                <option value="NONE">Use existing scan evidence</option>
                <option value="HIGH_RISK">Demo: High Risk (spec §27)</option>
                <option value="LOW_RISK">Demo: Low Risk / Fixed (spec §28)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-foreground">
            <input
              type="checkbox"
              checked={runImmediately}
              onChange={(e) => setRunImmediately(e.target.checked)}
              className="rounded"
            />
            Run full firewall analysis immediately (Diff → Risk Engine → AI Explanation)
          </label>
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-card-border text-xs font-semibold text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-4 py-2 rounded-xl bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? "Running..." : "Create & Analyze"}
          </button>
        </div>
      </form>
    </div>
  );
}
