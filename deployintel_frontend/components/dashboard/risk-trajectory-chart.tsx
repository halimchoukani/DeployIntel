"use client";

import React from "react";
import { TrendingUp } from "lucide-react";
import type { DeploymentSummary } from "@/lib/api/deployments";

export function RiskTrajectoryChart({ deployments }: { deployments: DeploymentSummary[] }) {
  const scored = [...deployments]
    .filter((d) => d.riskScore != null)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .slice(-20);

  const avg = scored.length > 0
    ? scored.reduce((sum, d) => sum + Number(d.riskScore ?? 0), 0) / scored.length
    : 0;
  const peak = scored.length > 0
    ? Math.max(...scored.map((d) => Number(d.riskScore ?? 0)))
    : 0;
  const blocks = deployments.filter(
    (d) => d.decision === "BLOCK" || d.decision === "OVERRIDE_BLOCK"
  ).length;

  const width = 640;
  const height = 150;
  const pad = { top: 18, right: 20, bottom: 20, left: 28 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const toX = (idx: number) =>
    scored.length <= 1 ? pad.left + plotW / 2 : pad.left + (idx / (scored.length - 1)) * plotW;
  const toY = (val: number) => pad.top + ((100 - Math.max(0, Math.min(100, val))) / 100) * plotH;

  const svgPts = scored.map((d, i) => ({ x: toX(i), y: toY(Number(d.riskScore ?? 0)), val: Number(d.riskScore ?? 0) }));
  const pathD = svgPts
    .map((pt, i) => {
      if (i === 0) return `M ${pt.x},${pt.y}`;
      const prev = svgPts[i - 1];
      const cx = (prev.x + pt.x) / 2;
      return `C ${cx},${prev.y} ${cx},${pt.y} ${pt.x},${pt.y}`;
    })
    .join(" ");
  const fillD =
    svgPts.length >= 2
      ? `${pathD} L ${svgPts[svgPts.length - 1].x},${height - pad.bottom} L ${svgPts[0].x},${height - pad.bottom} Z`
      : "";
  const thresholdY = toY(60);

  return (
    <section className="bg-card rounded-xl border border-card-border p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-accent" />
            <h2 className="text-sm font-semibold text-foreground">Deployment Risk Trajectory</h2>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Chronological Risk Score history across your latest analyzed deployments
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-0.5 bg-destructive block rounded" />
            <span className="text-[10px] text-muted-foreground">High Risk (60)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-0.5 bg-accent block rounded" />
            <span className="text-[10px] text-muted-foreground">Risk Score</span>
          </div>
        </div>
      </div>

      {scored.length < 2 ? (
        <div className="h-[150px] flex items-center justify-center rounded-lg border border-dashed border-card-border bg-muted/30 text-xs text-muted-foreground">
          Run at least 2 deployment analyses to plot your live risk trend.
        </div>
      ) : (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-[150px]">
          <defs>
            <linearGradient id="liveRiskGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.25" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <line
            x1={pad.left}
            y1={thresholdY}
            x2={width - pad.right}
            y2={thresholdY}
            stroke="var(--destructive)"
            strokeWidth="1"
            strokeDasharray="4 3"
            opacity="0.6"
          />
          <text x={width - pad.right - 2} y={thresholdY - 4} fontSize="8" fill="var(--destructive)" textAnchor="end" opacity="0.8">
            THRESHOLD: 60
          </text>
          <path d={fillD} fill="url(#liveRiskGradient)" />
          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" />
          {svgPts.map((pt, i) => (
            <circle
              key={i}
              cx={pt.x}
              cy={pt.y}
              r="3.5"
              fill={pt.val > 60 ? "var(--destructive)" : "var(--accent)"}
              className="stroke-background"
              strokeWidth="1.5"
            />
          ))}
        </svg>
      )}

      <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-card-border">
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Rolling Avg</p>
          <p className="text-lg font-bold text-foreground mt-0.5">{avg.toFixed(1)}</p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Peak Spike</p>
          <p className="text-lg font-bold text-destructive mt-0.5">{peak.toFixed(1)} Risk</p>
        </div>
        <div>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Total Blocks</p>
          <p className="text-lg font-bold text-foreground mt-0.5">{blocks} Intercepted</p>
        </div>
      </div>
    </section>
  );
}
