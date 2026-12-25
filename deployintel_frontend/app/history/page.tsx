"use client";

import React, { useState } from "react";
import Link from "next/link";
import { History, ArrowRight } from "lucide-react";
import { useAuditLogs } from "@/hooks/use-deployments";

const ACTION_FILTERS = [
  "",
  "CREATE_DEPLOYMENT",
  "START_ANALYSIS",
  "RISK_CALCULATED",
  "AI_ANALYSIS_COMPLETED",
  "APPROVE_DEPLOYMENT",
  "BLOCK_DEPLOYMENT",
  "OVERRIDE_DECISION",
  "RETEST_REQUESTED",
  "UPDATE_RISK_RULE",
];

export default function HistoryPage() {
  const [actionFilter, setActionFilter] = useState("");
  const { data: logs = [], isLoading } = useAuditLogs(actionFilter || undefined);

  return (
    <div className="px-6 py-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground tracking-tight flex items-center gap-2">
            <History className="w-6 h-6 text-[#5850ec]" /> History &amp; Audit Log
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Immutable traceability of all analyses, decisions, overrides, and rule updates (BR11).
          </p>
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-xl border border-card-border bg-card px-3 py-2 text-xs font-semibold text-foreground"
        >
          {ACTION_FILTERS.map((a) => (
            <option key={a || "ALL"} value={a}>{a || "All actions"}</option>
          ))}
        </select>
      </div>

      <div className="bg-card border border-card-border rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">Loading audit trail...</div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">No audit entries recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50 border-b border-card-border uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">Timestamp</th>
                  <th className="px-4 py-3 text-left font-semibold">Action</th>
                  <th className="px-4 py-3 text-left font-semibold">Actor</th>
                  <th className="px-4 py-3 text-left font-semibold">Entity</th>
                  <th className="px-4 py-3 text-left font-semibold">Details</th>
                  <th className="px-4 py-3 text-right font-semibold">Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-card-border">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                      {new Date(entry.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-foreground">{entry.action}</td>
                    <td className="px-4 py-3 text-foreground">{entry.userEmail ?? "system"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{entry.entityType}</td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted-foreground max-w-xs truncate">
                      {entry.newValue ?? entry.oldValue ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {entry.entityType === "DEPLOYMENT" && entry.entityId ? (
                        <Link
                          href={`/deployments/${entry.entityId}`}
                          className="inline-flex items-center gap-1 font-semibold text-[#5850ec] hover:underline"
                        >
                          View <ArrowRight className="w-3 h-3" />
                        </Link>
                      ) : (
                        "—"
                      )}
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
