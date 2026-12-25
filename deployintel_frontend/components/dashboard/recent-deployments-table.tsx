"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import type { DeploymentSummary } from "@/lib/api/deployments";

type FilterTab = "All" | "PRODUCTION" | "STAGING" | "BLOCKED";

const riskBadge: Record<string, string> = {
  LOW: "bg-success/10 text-success border border-success/20",
  MEDIUM: "bg-warning/10 text-warning border border-warning/20",
  HIGH: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20",
  CRITICAL: "bg-destructive/10 text-destructive border border-destructive/20",
};

const decisionText: Record<string, { dot: string; text: string }> = {
  ALLOW: { dot: "bg-success", text: "text-success" },
  OVERRIDE_ALLOW: { dot: "bg-success", text: "text-success" },
  BLOCK: { dot: "bg-destructive", text: "text-destructive" },
  OVERRIDE_BLOCK: { dot: "bg-destructive", text: "text-destructive" },
  MANUAL_REVIEW: { dot: "bg-warning", text: "text-warning" },
};

export function RecentDeploymentsTable({
  deployments,
  isLoading,
}: {
  deployments: DeploymentSummary[];
  isLoading?: boolean;
}) {
  const [activeTab, setActiveTab] = useState<FilterTab>("All");
  const [query, setQuery] = useState("");

  const filtered = deployments.filter((d) => {
    if (activeTab === "BLOCKED" && d.decision !== "BLOCK" && d.decision !== "OVERRIDE_BLOCK") return false;
    if ((activeTab === "PRODUCTION" || activeTab === "STAGING") && d.environment.toUpperCase() !== activeTab) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        d.projectName.toLowerCase().includes(q) ||
        (d.targetVersionNumber ?? "").toLowerCase().includes(q) ||
        (d.targetCommitSha ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <section className="mb-6 bg-card rounded-xl border border-card-border overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 border-b border-card-border">
        <div>
          <h2 className="text-sm font-semibold text-foreground">Recent Deployments</h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Live firewall verdicts, risk levels, and version comparisons
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5 border border-card-border">
            {(["All", "PRODUCTION", "STAGING", "BLOCKED"] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`text-[11px] font-medium px-2.5 py-1 rounded-md transition-all ${
                  activeTab === tab
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab === "All" ? "All" : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="w-3 h-3 absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter releases..."
              className="h-7 pl-6 pr-3 rounded-lg border border-input-border bg-input-bg text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-ring w-36"
            />
          </div>

          <Link href="/deployments" className="text-[11px] font-medium text-accent hover:underline flex items-center gap-0.5">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="p-10 text-center text-xs text-muted-foreground">Loading deployments...</div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center space-y-2">
          <p className="text-xs font-semibold text-foreground">No matching deployments</p>
          <p className="text-[11px] text-muted-foreground">
            {deployments.length === 0
              ? "Create your first deployment analysis to populate this table."
              : "Try clearing the filter or search query."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-card-border bg-muted/40">
                {["PROJECT", "COMPARISON", "ENVIRONMENT", "RISK SCORE", "DECISION", "DATE", "ACTION"].map((col) => (
                  <th
                    key={col}
                    className="text-left text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-5 py-3 whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-card-border">
              {filtered.slice(0, 8).map((dep) => {
                const dec = dep.decision ? decisionText[dep.decision] : null;
                return (
                  <tr key={dep.id} className="hover:bg-muted/40 transition-colors">
                    <td className="px-5 py-3.5 text-xs font-semibold text-foreground">{dep.projectName}</td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-mono font-semibold text-foreground">
                        {dep.sourceVersionNumber ?? "init"} → {dep.targetVersionNumber ?? "candidate"}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-mono">
                        {dep.targetCommitSha ? dep.targetCommitSha.slice(0, 7) : "—"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-[10px] font-semibold text-muted-foreground">{dep.environment}</td>
                    <td className="px-5 py-3.5">
                      {dep.riskLevel && dep.riskScore != null ? (
                        <span className={`text-[10px] font-bold px-2 py-1 rounded-lg ${riskBadge[dep.riskLevel]}`}>
                          {Math.round(Number(dep.riskScore))} {dep.riskLevel}
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">Pending</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      {dec ? (
                        <div className="flex items-center gap-1.5">
                          <span className={`w-1.5 h-1.5 rounded-full ${dec.dot}`} />
                          <span className={`text-[11px] font-bold ${dec.text}`}>{dep.decision}</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">{dep.status}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(dep.createdAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link href={`/deployments/${dep.id}`} className="text-xs font-semibold text-accent hover:underline">
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
