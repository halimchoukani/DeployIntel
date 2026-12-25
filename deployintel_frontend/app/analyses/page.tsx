"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Sparkles, Sliders, ArrowRight, Save } from "lucide-react";
import { useRecentAiAnalyses, useRiskRules } from "@/hooks/use-deployments";
import { useAuthUser } from "@/hooks/use-auth-user";

export default function AnalysesPage() {
  const { data: user } = useAuthUser();
  const { data: analyses = [], isLoading } = useRecentAiAnalyses();
  const rules = useRiskRules();
  const canEditRules = user?.role === "ADMIN" || user?.role === "SECURITY_ANALYST";
  const [weightEdits, setWeightEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const handleSaveRule = async (id: string) => {
    const raw = weightEdits[id];
    if (raw === undefined) return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    setSavingId(id);
    try {
      await rules.update.mutateAsync({ id, payload: { weight: parsed } });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-[#5850ec]" /> AI Risk Analyses &amp; Rules
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Inspect structured AI explanations and configure deterministic Risk Engine weights (BR12).
        </p>
      </div>

      {/* Risk Rules Config */}
      <section className="bg-card border border-card-border rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#5850ec]" /> Configurable Risk Engine Rules (BR12)
          </h2>
          {!canEditRules && (
            <span className="text-[11px] text-muted-foreground">Read-only (ADMIN or SECURITY_ANALYST to edit)</span>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-card-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 text-left">Rule</th>
                <th className="px-3 py-2 text-left">Category</th>
                <th className="px-3 py-2 text-left">Version</th>
                <th className="px-3 py-2 text-left">Weight</th>
                <th className="px-3 py-2 text-left">Enabled</th>
                {canEditRules && <th className="px-3 py-2 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {(rules.data ?? []).map((r) => (
                <tr key={r.id}>
                  <td className="px-3 py-2.5 font-medium text-foreground">{r.name}</td>
                  <td className="px-3 py-2.5 text-xs text-muted-foreground">{r.category}</td>
                  <td className="px-3 py-2.5 text-xs font-mono text-muted-foreground">{r.version}</td>
                  <td className="px-3 py-2.5">
                    {canEditRules ? (
                      <input
                        type="number"
                        step="1"
                        value={weightEdits[r.id] ?? String(r.weight)}
                        onChange={(e) => setWeightEdits((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        className="w-20 rounded-lg border border-card-border bg-background px-2 py-1 text-xs font-mono text-foreground"
                      />
                    ) : (
                      <span className="font-mono text-xs text-foreground">{r.weight}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-xs">
                    <span className={r.enabled ? "text-emerald-600 dark:text-emerald-400 font-semibold" : "text-muted-foreground"}>
                      {r.enabled ? "Active" : "Disabled"}
                    </span>
                  </td>
                  {canEditRules && (
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        disabled={savingId === r.id}
                        onClick={() => handleSaveRule(r.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold disabled:opacity-50"
                      >
                        <Save className="w-3 h-3" /> Save
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent AI Analyses */}
      <section className="space-y-3">
        <h2 className="text-sm font-bold text-foreground">Recent AI Analyses</h2>
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">Loading AI analyses...</div>
        ) : analyses.length === 0 ? (
          <div className="bg-card border border-card-border rounded-2xl p-8 text-center text-sm text-muted-foreground">
            No AI analyses yet. Run a deployment analysis from{" "}
            <Link href="/deployments" className="text-[#5850ec] hover:underline">Deployments</Link>.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {analyses.map((a) => (
              <div key={a.id} className="bg-card border border-card-border rounded-2xl p-5 space-y-2">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono">{a.modelName}</span>
                  <span>Confidence: {Math.round(Number(a.confidence ?? 0) * 100)}%</span>
                </div>
                <p className="text-sm text-foreground">{a.summary}</p>
                <div className="flex items-center justify-between pt-2 border-t border-card-border">
                  <span className="text-[11px] text-muted-foreground">{a.problems.length} problem(s) &middot; {a.recommendations.length} recommendation(s)</span>
                  <Link
                    href={`/deployments/${a.deploymentId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#5850ec] hover:underline"
                  >
                    Open <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
