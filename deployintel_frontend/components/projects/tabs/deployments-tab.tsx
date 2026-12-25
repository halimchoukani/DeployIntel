"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, Plus } from "lucide-react";
import type { Project } from "@/lib/api/project";
import { useDeployments } from "@/hooks/use-deployments";
import type { DeploymentDecision } from "@/lib/api/deployments";

interface DeploymentsTabProps {
  project: Project;
}

function decisionStyle(decision: DeploymentDecision | null) {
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

export function DeploymentsTab({ project }: DeploymentsTabProps) {
  const { data: deployments = [], isLoading } = useDeployments(project.id);
  const [filterEnv, setFilterEnv] = useState("ALL");
  const [filterDecision, setFilterDecision] = useState("ALL");
  const [search, setSearch] = useState("");

  const filtered = deployments.filter((d) => {
    if (filterEnv !== "ALL" && d.environment.toUpperCase() !== filterEnv) return false;
    if (filterDecision !== "ALL" && (d.decision ?? d.status) !== filterDecision) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (d.targetVersionNumber ?? "").toLowerCase().includes(q) ||
        (d.sourceVersionNumber ?? "").toLowerCase().includes(q) ||
        (d.targetCommitSha ?? "").toLowerCase().includes(q) ||
        (d.decisionReason ?? "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search versions or SHA..."
              className="h-9 pl-8 pr-3 rounded-xl border border-card-border bg-card text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring w-56"
            />
          </div>
          <select
            value={filterEnv}
            onChange={(e) => setFilterEnv(e.target.value)}
            className="h-9 px-3 rounded-xl border border-card-border bg-card text-xs font-medium text-foreground"
          >
            <option value="ALL">All environments</option>
            <option value="PRODUCTION">Production</option>
            <option value="STAGING">Staging</option>
            <option value="DEVELOPMENT">Development</option>
          </select>
          <select
            value={filterDecision}
            onChange={(e) => setFilterDecision(e.target.value)}
            className="h-9 px-3 rounded-xl border border-card-border bg-card text-xs font-medium text-foreground"
          >
            <option value="ALL">All decisions</option>
            <option value="ALLOW">ALLOW</option>
            <option value="BLOCK">BLOCK</option>
            <option value="MANUAL_REVIEW">MANUAL_REVIEW</option>
            <option value="OVERRIDE_ALLOW">OVERRIDE_ALLOW</option>
            <option value="OVERRIDE_BLOCK">OVERRIDE_BLOCK</option>
          </select>
        </div>

        <Link
          href="/deployments"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5850ec] hover:bg-[#4d44e7] text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" /> New Analysis
        </Link>
      </div>

      {/* Table */}
      <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-10 text-center text-xs text-muted-foreground">Loading deployments...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">No deployments found</p>
            <p className="text-xs text-muted-foreground">
              {deployments.length === 0
                ? "Create a deployment analysis to compare versions and score deployment risk."
                : "Try adjusting your filters."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 border-b border-card-border uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Comparison</th>
                  <th className="px-4 py-3 text-left font-semibold">Environment</th>
                  <th className="px-4 py-3 text-left font-semibold">Risk Score</th>
                  <th className="px-4 py-3 text-left font-semibold">Decision</th>
                  <th className="px-4 py-3 text-left font-semibold">Reviewer</th>
                  <th className="px-4 py-3 text-left font-semibold">Date</th>
                  <th className="px-4 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-mono font-semibold text-foreground">
                        {d.sourceVersionNumber ?? "initial"} → {d.targetVersionNumber ?? "candidate"}
                      </p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {d.targetCommitSha ? d.targetCommitSha.slice(0, 7) : "—"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{d.environment}</td>
                    <td className="px-4 py-3 font-bold text-foreground">
                      {d.riskScore != null ? `${Number(d.riskScore).toFixed(1)} (${d.riskLevel})` : "Pending"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${decisionStyle(d.decision)}`}>
                        {d.decision ?? d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{d.reviewedByEmail ?? "Auto"}</td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {new Date(d.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/deployments/${d.id}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#5850ec] hover:underline"
                      >
                        Inspect <ArrowRight className="w-3 h-3" />
                      </Link>
                    </td>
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
