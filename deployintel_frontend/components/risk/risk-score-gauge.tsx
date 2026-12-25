"use client";

import React from "react";
import type { DeploymentRiskResponse, RiskLevel } from "@/lib/api/deployments";

function levelStyles(level: RiskLevel): { badge: string; bar: string; ring: string } {
  switch (level) {
    case "CRITICAL":
      return {
        badge: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
        bar: "bg-red-500",
        ring: "text-red-500",
      };
    case "HIGH":
      return {
        badge: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
        bar: "bg-orange-500",
        ring: "text-orange-500",
      };
    case "MEDIUM":
      return {
        badge: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        bar: "bg-amber-500",
        ring: "text-amber-500",
      };
    default:
      return {
        badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
        bar: "bg-emerald-500",
        ring: "text-emerald-500",
      };
  }
}

export function RiskScoreGauge({ risk }: { risk: DeploymentRiskResponse }) {
  const score = Math.max(0, Math.min(100, Number(risk.finalScore ?? 0)));
  const styles = levelStyles(risk.riskLevel);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const factors = [
    { label: "Security Risk", value: Number(risk.securityRisk), weight: Math.round(risk.securityWeight * 100) },
    { label: "Test Risk", value: Number(risk.testRisk), weight: Math.round(risk.testWeight * 100) },
    { label: "Performance Risk", value: Number(risk.performanceRisk), weight: Math.round(risk.performanceWeight * 100) },
    { label: "Regression Risk", value: Number(risk.regressionRisk), weight: Math.round(risk.regressionWeight * 100) },
  ];

  return (
    <div className="bg-card border border-card-border rounded-2xl p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground">Deterministic Risk Score</h3>
          <p className="text-xs text-muted-foreground">Rule version {risk.ruleVersion} (higher = riskier)</p>
        </div>
        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${styles.badge}`}>
          {risk.riskLevel}
        </span>
      </div>

      <div className="flex items-center gap-6">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              className="text-muted"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              className={styles.ring}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold text-foreground leading-none">
              {Math.round(score)}
            </span>
            <span className="text-[10px] font-semibold text-muted-foreground mt-0.5">/ 100</span>
          </div>
        </div>

        <div className="flex-1 space-y-3">
          {factors.map((f) => {
            const pct = Math.max(0, Math.min(100, f.value));
            const color =
              pct > 80 ? "bg-red-500" : pct > 60 ? "bg-orange-500" : pct > 30 ? "bg-amber-500" : "bg-emerald-500";
            return (
              <div key={f.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {f.label} <span className="text-muted-foreground">({f.weight}%)</span>
                  </span>
                  <span className="font-mono font-semibold text-foreground">{f.value.toFixed(1)}</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {risk.criticalSecurityFinding && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-2.5 text-xs text-red-600 dark:text-red-400 font-medium">
          Hard block triggered (BR03): Critical security vulnerability detected.
        </div>
      )}
    </div>
  );
}
