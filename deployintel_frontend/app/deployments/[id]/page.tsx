"use client";

import React, { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  GitCompare,
  Play,
  RefreshCw,
  CheckCircle2,
  Ban,
  ShieldAlert,
  History,
  FileWarning,
} from "lucide-react";
import { useDeploymentDetail } from "@/hooks/use-deployments";
import { useAuthUser } from "@/hooks/use-auth-user";
import { RiskScoreGauge } from "@/components/risk/risk-score-gauge";
import { AIAnalysisPanel } from "@/components/ai/ai-analysis-panel";
import { ReviewModal } from "@/components/deployment/review-modal";

export default function DeploymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { data: user } = useAuthUser();
  const detail = useDeploymentDetail(id);

  const [reviewMode, setReviewMode] = useState<"APPROVE" | "BLOCK" | "OVERRIDE_ALLOW" | "OVERRIDE_BLOCK" | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const d = detail.deployment.data;
  const canOverride = user?.role === "ADMIN" || user?.role === "SECURITY_ANALYST";
  const canBlock = user?.role !== "DEVELOPER";

  if (detail.deployment.isLoading) {
    return <div className="p-12 text-center text-sm text-muted-foreground">Loading deployment firewall analysis...</div>;
  }
  if (!d) {
    return (
      <div className="p-12 text-center space-y-3">
        <p className="text-sm font-semibold text-foreground">Deployment not found</p>
        <Link href="/deployments" className="text-xs text-[#5850ec] hover:underline">Back to Deployments</Link>
      </div>
    );
  }

  const handleReviewSubmit = async (reason: string) => {
    if (!reviewMode) return;
    setReviewError(null);
    try {
      if (reviewMode === "APPROVE") {
        await detail.approve.mutateAsync(reason);
      } else if (reviewMode === "BLOCK") {
        await detail.block.mutateAsync(reason);
      } else {
        await detail.override.mutateAsync({ decision: reviewMode, reason });
      }
      setReviewMode(null);
    } catch (err: unknown) {
      setReviewError(err instanceof Error ? err.message : "Action failed");
    }
  };

  const handleRetest = async () => {
    const fresh = await detail.retest.mutateAsync();
    router.push(`/deployments/${fresh.id}`);
  };

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link href="/deployments" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Deployments
          </Link>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
            {d.projectName} —{" "}
            <span className="font-mono text-[#5850ec]">
              {d.sourceVersionNumber ?? "initial"} → {d.targetVersionNumber ?? "candidate"}
            </span>
          </h1>
          <p className="text-xs text-muted-foreground">
            Environment: {d.environment} &middot; Status: {d.status} &middot; Decision:{" "}
            <strong className="text-foreground">{d.decision ?? "PENDING"}</strong>
          </p>
          {d.decisionReason && (
            <p className="text-xs text-foreground bg-muted/60 border border-card-border rounded-lg px-3 py-1.5 inline-block mt-1">
              {d.decisionReason}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {!d.decision && (
            <button
              type="button"
              onClick={() => detail.analyze.mutate(undefined)}
              disabled={detail.analyze.isPending}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold"
            >
              <Play className="w-3.5 h-3.5" /> {detail.analyze.isPending ? "Analyzing..." : "Run Analysis"}
            </button>
          )}
          <button
            type="button"
            onClick={handleRetest}
            disabled={detail.retest.isPending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-card-border text-xs font-semibold text-foreground hover:bg-muted"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${detail.retest.isPending ? "animate-spin" : ""}`} /> Retest (New Run)
          </button>
          <button
            type="button"
            onClick={() => setReviewMode("APPROVE")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Allow
          </button>
          {canBlock && (
            <button
              type="button"
              onClick={() => setReviewMode("BLOCK")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              <Ban className="w-3.5 h-3.5" /> Block
            </button>
          )}
          {canOverride && (
            <button
              type="button"
              onClick={() => setReviewMode(d.decision === "BLOCK" ? "OVERRIDE_ALLOW" : "OVERRIDE_BLOCK")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Override
            </button>
          )}
        </div>
      </div>

      {/* Main grid: Risk Gauge + AI Explanation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {detail.risk.data ? (
          <RiskScoreGauge risk={detail.risk.data} />
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
            Risk assessment not calculated yet. Click <strong>Run Analysis</strong>.
          </div>
        )}

        {detail.ai.data ? (
          <AIAnalysisPanel
            analysis={detail.ai.data}
            onRegenerate={() => detail.regenAi.mutate()}
            isRegenerating={detail.regenAi.isPending}
          />
        ) : (
          <div className="bg-card border border-card-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
            AI analysis not generated yet.
          </div>
        )}
      </div>

      {/* Version Diff */}
      {detail.diff.data && (
        <div className="bg-card border border-card-border rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-[#5850ec]" />
            <h3 className="text-sm font-bold text-foreground">Version Comparison (Diff)</h3>
          </div>
          <p className="text-xs text-muted-foreground">{detail.diff.data.diffSummary}</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
            <DiffStat label="Added" value={detail.diff.data.filesAdded} cls="text-emerald-600 dark:text-emerald-400" />
            <DiffStat label="Modified" value={detail.diff.data.filesModified} cls="text-amber-600 dark:text-amber-400" />
            <DiffStat label="Deleted" value={detail.diff.data.filesDeleted} cls="text-red-600 dark:text-red-400" />
            <DiffStat label="+Lines" value={detail.diff.data.linesAdded} cls="text-emerald-600 dark:text-emerald-400" />
            <DiffStat label="-Lines" value={detail.diff.data.linesDeleted} cls="text-red-600 dark:text-red-400" />
          </div>
          {detail.diff.data.sensitiveModules.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-semibold text-red-600 dark:text-red-400 flex items-center gap-1">
                <FileWarning className="w-3.5 h-3.5" /> Sensitive modules (BR06):
              </span>
              {detail.diff.data.sensitiveModules.map((m) => (
                <span key={m} className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Human Reviews + Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-card border border-card-border rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-foreground">Human Review History</h3>
          {(detail.reviews.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No analyst reviews recorded yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {(detail.reviews.data ?? []).map((r) => (
                <li key={r.id} className="rounded-xl border border-card-border p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-foreground">
                      {r.aiDecision ?? "—"} → {r.analystDecision} {r.override && "(OVERRIDE)"}
                    </span>
                    <span className="text-muted-foreground">{new Date(r.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-foreground">{r.reason}</p>
                  <p className="text-muted-foreground">By {r.analystEmail} ({r.analystRole})</p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="bg-card border border-card-border rounded-2xl p-6 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
            <History className="w-4 h-4 text-[#5850ec]" /> Audit Log (BR11)
          </h3>
          {(detail.audit.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No audit entries yet.</p>
          ) : (
            <ul className="space-y-2">
              {(detail.audit.data ?? []).map((log) => (
                <li key={log.id} className="flex items-start justify-between gap-2 text-xs border-b border-card-border pb-2 last:border-0">
                  <div>
                    <span className="font-mono font-bold text-foreground">{log.action}</span>
                    <div className="text-muted-foreground">{log.userEmail ?? "system"}</div>
                  </div>
                  <span className="text-[11px] text-muted-foreground shrink-0">
                    {new Date(log.createdAt).toLocaleTimeString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ReviewModal
        mode={reviewMode ?? "APPROVE"}
        isOpen={reviewMode !== null}
        isSubmitting={detail.approve.isPending || detail.block.isPending || detail.override.isPending}
        error={reviewError}
        onClose={() => {
          setReviewMode(null);
          setReviewError(null);
        }}
        onSubmit={handleReviewSubmit}
      />
    </div>
  );
}

function DiffStat({ label, value, cls }: { label: string; value: number; cls: string }) {
  return (
    <div className="rounded-xl bg-muted/50 border border-card-border py-2.5">
      <div className={`text-lg font-extrabold ${cls}`}>{value}</div>
      <div className="text-[10px] uppercase font-semibold text-muted-foreground">{label}</div>
    </div>
  );
}
