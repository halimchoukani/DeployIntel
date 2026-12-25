"use client";

import React from "react";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useProjects } from "@/hooks/use-projects";
import { useDeployments, useDeploymentKpis, useAuditLogs } from "@/hooks/use-deployments";
import { StatCard } from "@/components/dashboard/stat-card";
import { RequiresAttentionPanel } from "@/components/dashboard/requires-attention-panel";
import { PipelineVerificationFlow } from "@/components/dashboard/pipeline-verification-flow";
import { RecentDeploymentsTable } from "@/components/dashboard/recent-deployments-table";
import { RiskTrajectoryChart } from "@/components/dashboard/risk-trajectory-chart";

export default function DashboardPage() {
  const { data: user } = useAuthUser();
  const { data: projects = [] } = useProjects();
  const { data: deployments = [], isLoading } = useDeployments();
  const { data: kpis } = useDeploymentKpis();
  const { data: auditLogs = [] } = useAuditLogs();

  const displayName = user?.firstName
    ? user.firstName
    : user?.email
    ? user.email.split("@")[0]
    : "there";

  const handleExportAudit = () => {
    const blob = new Blob([JSON.stringify(auditLogs, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deployintel-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalDeployments = kpis?.totalDeployments ?? deployments.length;
  const blocked = kpis?.blockedDeployments ?? 0;
  const review = kpis?.manualReviewDeployments ?? 0;
  const avgRisk = Number(kpis?.averageRiskScore ?? 0);

  return (
    <div className="px-6 py-6 max-w-[1400px]">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-1.5 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
              Firewall Sentinel Online
            </span>
          </div>
          <h1 className="text-3xl font-bold text-foreground leading-tight">Welcome back, {displayName}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live deployment gates, risk scores, and AI explanations across your monitored pipelines.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportAudit}
            disabled={auditLogs.length === 0}
            className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground border border-card-border bg-card hover:bg-muted px-3 py-2 rounded-lg transition-colors shadow-xs disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export Audit Log
          </button>
          <Link
            href="/deployments"
            className="flex items-center gap-1.5 text-xs font-semibold text-white bg-[#5850ec] hover:bg-[#4d44e7] px-3 py-2 rounded-lg transition-colors shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            New Deployment
          </Link>
        </div>
      </div>

      {/* Live stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Managed Projects"
          value={projects.length}
          subtitle={`${projects.filter((p) => p.status === "ACTIVE").length} active`}
        />
        <StatCard
          label="Deployment Analyses"
          value={totalDeployments}
          subtitle={`${kpis?.allowedDeployments ?? 0} allowed`}
        />
        <StatCard
          label="Blocked Gates"
          value={blocked}
          subtitle="Firewall enforced"
          badge={review > 0 ? { label: `${review} need review`, color: "yellow" } : undefined}
          statusDot={
            blocked > 0
              ? { color: "red", label: "Blocks recorded" }
              : { color: "green", label: "No active blocks" }
          }
        />
        <StatCard
          label="Average Risk Score"
          value={avgRisk.toFixed(1)}
          subtitle={avgRisk <= 30 ? "LOW risk zone" : avgRisk <= 60 ? "MEDIUM risk zone" : "HIGH/CRITICAL zone"}
        />
      </div>

      <RequiresAttentionPanel deployments={deployments} />
      <PipelineVerificationFlow latest={deployments[0]} />
      <RecentDeploymentsTable deployments={deployments} isLoading={isLoading} />
      <RiskTrajectoryChart deployments={deployments} />
    </div>
  );
}
