"use client";

import React from "react";
import { Sparkles, AlertTriangle, Lightbulb, HelpCircle, RefreshCw } from "lucide-react";
import type { AIAnalysisResponse } from "@/lib/api/deployments";

interface AIAnalysisPanelProps {
  analysis: AIAnalysisResponse;
  onRegenerate?: () => void;
  isRegenerating?: boolean;
}

export function AIAnalysisPanel({ analysis, onRegenerate, isRegenerating }: AIAnalysisPanelProps) {
  const confidencePct = Math.round(Number(analysis.confidence ?? 0) * 100);

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-[#5850ec] flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">AI Risk Explanation</h3>
            <p className="text-[11px] text-muted-foreground">
              Model: {analysis.modelName} &middot; Prompt {analysis.promptVersion} &middot; Confidence {confidencePct}%
            </p>
          </div>
        </div>
        {onRegenerate && (
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-card-border text-xs font-semibold text-foreground hover:bg-muted transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRegenerating ? "animate-spin" : ""}`} />
            Regenerate
          </button>
        )}
      </div>

      <p className="text-sm text-foreground leading-relaxed bg-muted/50 rounded-xl p-4 border border-card-border">
        {analysis.summary}
      </p>

      {analysis.problems.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Identified Problems
          </h4>
          <ul className="space-y-2">
            {analysis.problems.map((p, i) => (
              <li
                key={i}
                className="flex items-start justify-between gap-3 rounded-xl border border-card-border px-3.5 py-2.5 text-xs"
              >
                <div>
                  <div className="font-semibold text-foreground">{p.title}</div>
                  {p.detail && <p className="text-muted-foreground mt-0.5">{p.detail}</p>}
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  {p.severity}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.possibleCauses.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-indigo-500" /> Possible Causes (Hypotheses)
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">
            {analysis.possibleCauses.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {analysis.recommendations.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-emerald-500" /> Recommendations
          </h4>
          <ul className="list-disc pl-5 space-y-1 text-xs text-foreground">
            {analysis.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-[11px] text-muted-foreground border-t border-card-border pt-3">
        BR07/BR08: The deterministic Risk Engine owns the Risk Score and firewall decision. AI output is advisory only.
      </p>
    </div>
  );
}
