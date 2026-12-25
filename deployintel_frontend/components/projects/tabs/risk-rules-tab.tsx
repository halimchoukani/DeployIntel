"use client";

import React, { useState } from "react";
import { Sliders, Save, Plus, Trash2, Lock, ShieldCheck, AlertCircle } from "lucide-react";
import type { Project } from "@/lib/api/project";
import { useProjectRiskRules } from "@/hooks/use-deployments";
import type { RiskRuleItem } from "@/lib/api/deployments";

export function RiskRulesTab({ project }: { project: Project }) {
  const { rules, canEdit, isLoading, create, update, remove } = useProjectRiskRules(project.id);
  const [edits, setEdits] = useState<Record<string, { weight?: string; threshold?: string }>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [newRule, setNewRule] = useState<{
    name: string;
    category: RiskRuleItem["category"];
    weight: string;
    threshold: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  }>({
    name: "",
    category: "SECURITY",
    weight: "10",
    threshold: "0",
    severity: "MEDIUM",
  });

  const enabledFactorSum = rules
    .filter((r) => r.enabled && r.name.startsWith("Spec Factor:"))
    .reduce((sum, r) => sum + Number(r.weight || 0), 0);

  const handleSave = async (rule: RiskRuleItem) => {
    setFeedback(null);
    const e = edits[rule.id];
    const weight = e?.weight !== undefined ? Number(e.weight) : rule.weight;
    const threshold = e?.threshold !== undefined ? Number(e.threshold) : rule.threshold;
    if (!Number.isFinite(weight) || weight < 0) {
      setFeedback({ ok: false, message: "Weight must be a non-negative number." });
      return;
    }
    try {
      await update.mutateAsync({
        ruleId: rule.id,
        payload: {
          weight,
          threshold: threshold !== null && Number.isFinite(threshold) ? threshold : undefined,
        },
      });
      setEdits((prev) => {
        const next = { ...prev };
        delete next[rule.id];
        return next;
      });
      setFeedback({ ok: true, message: `Saved "${rule.name}". Team members have been notified.` });
    } catch (err: unknown) {
      setFeedback({ ok: false, message: err instanceof Error ? err.message : "Failed to update rule." });
    }
  };

  const handleToggle = async (rule: RiskRuleItem) => {
    setFeedback(null);
    try {
      await update.mutateAsync({ ruleId: rule.id, payload: { enabled: !rule.enabled } });
      setFeedback({ ok: true, message: `${!rule.enabled ? "Enabled" : "Disabled"} "${rule.name}".` });
    } catch (err: unknown) {
      setFeedback({ ok: false, message: err instanceof Error ? err.message : "Failed to toggle rule." });
    }
  };

  const handleDelete = async (rule: RiskRuleItem) => {
    if (!confirm(`Delete risk rule "${rule.name}"?`)) return;
    setFeedback(null);
    try {
      await remove.mutateAsync(rule.id);
      setFeedback({ ok: true, message: `Deleted "${rule.name}".` });
    } catch (err: unknown) {
      setFeedback({ ok: false, message: err instanceof Error ? err.message : "Failed to delete rule." });
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!newRule.name.trim()) {
      setFeedback({ ok: false, message: "Rule name is required." });
      return;
    }
    try {
      await create.mutateAsync({
        name: newRule.name.trim(),
        category: newRule.category,
        weight: Number(newRule.weight) || 10,
        threshold: Number(newRule.threshold) || 0,
        severity: newRule.severity,
        enabled: true,
      });
      setNewRule({ name: "", category: "SECURITY", weight: "10", threshold: "0", severity: "MEDIUM" });
      setShowAdd(false);
      setFeedback({ ok: true, message: "Custom risk rule added to this project." });
    } catch (err: unknown) {
      setFeedback({ ok: false, message: err instanceof Error ? err.message : "Failed to create rule." });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Permission banner */}
      <div className="bg-card border border-card-border rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[#5850ec]" />
            <h3 className="text-sm font-bold text-foreground">Project Risk Rules — {project.name}</h3>
          </div>
          <p className="text-xs text-muted-foreground">
            Each project owns its own deterministic Risk Engine weights and thresholds (normalized sum:{" "}
            <strong className="text-foreground">{enabledFactorSum.toFixed(0)}</strong>).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {canEdit ? (
            <>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <ShieldCheck className="w-3.5 h-3.5" /> Edit access granted
              </span>
              <button
                type="button"
                onClick={() => setShowAdd((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-card-border">
              <Lock className="w-3.5 h-3.5" /> Read-only · Only Owner or Security Analyst can edit
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-medium border ${
            feedback.ok
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          {feedback.message}
        </div>
      )}

      {/* Add Rule Form */}
      {showAdd && canEdit && (
        <form onSubmit={handleCreate} className="bg-card border border-card-border rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
          <div className="sm:col-span-2">
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Rule Name</label>
            <input
              type="text"
              value={newRule.name}
              onChange={(e) => setNewRule((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Strict API Latency Cap"
              className="w-full h-9 px-3 rounded-lg border border-card-border bg-background text-xs text-foreground"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Category</label>
            <select
              value={newRule.category}
              onChange={(e) => setNewRule((p) => ({ ...p, category: e.target.value as RiskRuleItem["category"] }))}
              className="w-full h-9 px-2 rounded-lg border border-card-border bg-background text-xs text-foreground"
            >
              <option value="SECURITY">SECURITY</option>
              <option value="TEST">TEST</option>
              <option value="PERFORMANCE">PERFORMANCE</option>
              <option value="REGRESSION">REGRESSION</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Weight</label>
            <input
              type="number"
              step="1"
              value={newRule.weight}
              onChange={(e) => setNewRule((p) => ({ ...p, weight: e.target.value }))}
              className="w-full h-9 px-3 rounded-lg border border-card-border bg-background text-xs font-mono text-foreground"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold uppercase text-muted-foreground block mb-1">Threshold</label>
            <input
              type="number"
              step="1"
              value={newRule.threshold}
              onChange={(e) => setNewRule((p) => ({ ...p, threshold: e.target.value }))}
              className="w-full h-9 px-3 rounded-lg border border-card-border bg-background text-xs font-mono text-foreground"
            />
          </div>
          <button
            type="submit"
            disabled={create.isPending}
            className="h-9 px-4 rounded-lg bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold disabled:opacity-50"
          >
            {create.isPending ? "Adding..." : "Create"}
          </button>
        </form>
      )}

      {/* Rules Table */}
      <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-muted-foreground">Loading project risk rules...</div>
        ) : rules.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted-foreground">No risk rules configured for this project.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 border-b border-card-border uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Rule</th>
                  <th className="px-4 py-3 text-left font-semibold">Category</th>
                  <th className="px-4 py-3 text-left font-semibold">Weight</th>
                  <th className="px-4 py-3 text-left font-semibold">Threshold</th>
                  <th className="px-4 py-3 text-left font-semibold">Status</th>
                  {canEdit && <th className="px-4 py-3 text-right font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {rules.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{r.name}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{r.version}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground font-medium">{r.category}</td>
                    <td className="px-4 py-3">
                      {canEdit ? (
                        <input
                          type="number"
                          step="1"
                          value={edits[r.id]?.weight ?? String(r.weight)}
                          onChange={(e) =>
                            setEdits((prev) => ({ ...prev, [r.id]: { ...prev[r.id], weight: e.target.value } }))
                          }
                          className="w-20 h-8 px-2 rounded-lg border border-card-border bg-background font-mono text-foreground"
                        />
                      ) : (
                        <span className="font-mono font-semibold text-foreground">{r.weight}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canEdit ? (
                        <input
                          type="number"
                          step="1"
                          value={edits[r.id]?.threshold ?? String(r.threshold ?? 0)}
                          onChange={(e) =>
                            setEdits((prev) => ({ ...prev, [r.id]: { ...prev[r.id], threshold: e.target.value } }))
                          }
                          className="w-20 h-8 px-2 rounded-lg border border-card-border bg-background font-mono text-foreground"
                        />
                      ) : (
                        <span className="font-mono text-muted-foreground">{r.threshold ?? 0}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canEdit ? (
                        <button
                          type="button"
                          onClick={() => handleToggle(r)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                            r.enabled
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                              : "bg-muted text-muted-foreground border-card-border"
                          }`}
                        >
                          {r.enabled ? "Active" : "Disabled"}
                        </button>
                      ) : (
                        <span
                          className={`text-[11px] font-semibold ${
                            r.enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                          }`}
                        >
                          {r.enabled ? "Active" : "Disabled"}
                        </span>
                      )}
                    </td>
                    {canEdit && (
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSave(r)}
                            disabled={update.isPending}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#5850ec] hover:bg-[#4d44e7] text-white font-semibold disabled:opacity-50"
                          >
                            <Save className="w-3 h-3" /> Save
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(r)}
                            disabled={remove.isPending}
                            title="Delete rule"
                            className="p-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
