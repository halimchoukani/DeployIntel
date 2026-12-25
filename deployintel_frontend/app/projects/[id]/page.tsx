"use client";

import React, { useState, use, useSyncExternalStore } from "react";
import Link from "next/link";
import { useProject } from "@/hooks/use-projects";
import { useDeployments, useProjectRiskRules } from "@/hooks/use-deployments";
import { useReleases } from "@/hooks/use-releases";
import { useTestHistory } from "@/hooks/use-gate";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectKpis } from "@/components/projects/project-kpis";
import { OverviewTab } from "@/components/projects/tabs/overview-tab";
import { CommitsTab } from "@/components/projects/tabs/commits-tab";
import { DeploymentsTab } from "@/components/projects/tabs/deployments-tab";
import { SettingsTab } from "@/components/projects/tabs/settings-tab";
import { ReleasesTab } from "@/components/projects/tabs/releases-tab";
import { EnvironmentsTab } from "@/components/projects/tabs/environments-tab";
import { TestHistoryTab } from "@/components/projects/tabs/test-history-tab";
import { MembersTab } from "@/components/projects/tabs/members-tab";
import { RiskRulesTab } from "@/components/projects/tabs/risk-rules-tab";
import { GateCheckModal } from "@/components/projects/gate-check-modal";
import {
  Activity,
  GitCommit,
  Layers,
  Settings,
  Tag,
  Box,
  History,
  Users,
  Sliders,
} from "lucide-react";

const VALID_TABS = [
  "overview",
  "commits",
  "deployments",
  "releases",
  "test-history",
  "environments",
  "risk-rules",
  "members",
  "settings",
];

const emptySubscribe = () => () => {};
function getUrlTabSnapshot(): string | null {
  if (typeof window === "undefined") return null;
  const urlTab = new URLSearchParams(window.location.search).get("tab");
  return urlTab && VALID_TABS.includes(urlTab) ? urlTab : null;
}

export default function ProjectDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const { data: project, isLoading, error } = useProject(id);
  const { data: deployments = [] } = useDeployments(id);
  const { data: releases = [] } = useReleases(id);
  const { data: testRuns = [] } = useTestHistory(id);
  const { rules: riskRules } = useProjectRiskRules(id);

  const urlTab = useSyncExternalStore(emptySubscribe, getUrlTabSnapshot, () => null);
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const activeTab = selectedTab ?? urlTab ?? "overview";
  const [isGateCheckModalOpen, setIsGateCheckModalOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="px-8 py-12 max-w-[1400px]">
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="w-8 h-8 border-3 border-card-border border-t-[#5850ec] rounded-full animate-spin" />
          <p className="text-xs text-muted-foreground font-medium">Loading project details…</p>
        </div>
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="px-8 py-24 max-w-[1400px] text-center space-y-3">
        <p className="text-base font-bold text-foreground">Project not found</p>
        <p className="text-xs text-muted-foreground">
          {error instanceof Error ? error.message : "This project does not exist or you do not have access."}
        </p>
        <Link href="/projects" className="inline-block text-xs font-semibold text-[#5850ec] hover:underline">
          ← Back to Projects
        </Link>
      </div>
    );
  }

  const latest = deployments[0];
  const allowedCount = deployments.filter(
    (d) => d.decision === "ALLOW" || d.decision === "OVERRIDE_ALLOW"
  ).length;
  const blockedCount = deployments.filter(
    (d) => d.decision === "BLOCK" || d.decision === "OVERRIDE_BLOCK"
  ).length;
  const activeRulesCount = riskRules.filter((r) => r.enabled).length;

  const tabs: { id: string; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "deployments", label: "Deployments", icon: Layers, count: deployments.length },
    { id: "releases", label: "Releases", icon: Tag, count: releases.length },
    { id: "commits", label: "Commits", icon: GitCommit },
    { id: "test-history", label: "Test History", icon: History, count: testRuns.length },
    { id: "environments", label: "Test Environments", icon: Box },
    { id: "risk-rules", label: "Risk Rules", icon: Sliders, count: riskRules.length },
    { id: "members", label: "Team & Members", icon: Users },
    { id: "settings", label: "CI/CD & Settings", icon: Settings },
  ];

  return (
    <div className="px-8 py-8 max-w-[1400px] mx-auto min-h-screen">
      {/* 1. Project Header */}
      <ProjectHeader
        project={project}
        lastEvaluatedAt={latest?.completedAt ?? latest?.createdAt ?? null}
        onTriggerGateCheck={() => setIsGateCheckModalOpen(true)}
      />

      {/* 2. Live Project KPIs */}
      <ProjectKpis
        projectId={project.id}
        latestRiskScore={latest?.riskScore != null ? Number(latest.riskScore) : null}
        latestRiskLevel={latest?.riskLevel ?? null}
        allowedCount={allowedCount}
        blockedCount={blockedCount}
        totalDeployments={deployments.length}
        releasesCount={releases.length}
        testRunsCount={testRuns.length}
        activeRulesCount={activeRulesCount}
      />

      {/* 3. Navigation Tabs */}
      <div className="border-b border-card-border mb-6 flex items-center gap-1 overflow-x-auto scrollbar-none">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedTab(tab.id)}
              className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all whitespace-nowrap -mb-px ${
                isActive
                  ? "border-[#5850ec] dark:border-indigo-400 text-[#5850ec] dark:text-indigo-400"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-zinc-400"
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-[#5850ec] dark:text-indigo-400" : "text-muted-foreground"}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                    isActive
                      ? "bg-indigo-50 dark:bg-indigo-950/60 text-[#5850ec] dark:text-indigo-400"
                      : "bg-muted text-muted-foreground border border-card-border"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Active Tab Content */}
      <div className="animate-in fade-in duration-150">
        {activeTab === "overview" && (
          <OverviewTab
            project={project}
            deployments={deployments}
            releases={releases}
            testRuns={testRuns}
            riskRules={riskRules}
            onNavigateToTab={setSelectedTab}
            onTriggerGateCheck={() => setIsGateCheckModalOpen(true)}
          />
        )}
        {activeTab === "commits" && (
          <CommitsTab
            project={project}
            onRunAnalysis={() => setIsGateCheckModalOpen(true)}
          />
        )}
        {activeTab === "deployments" && <DeploymentsTab project={project} />}
        {activeTab === "releases" && (
          <ReleasesTab
            project={project}
            onNavigateToTestHistory={() => setSelectedTab("test-history")}
          />
        )}
        {activeTab === "test-history" && (
          <TestHistoryTab
            project={project}
            onTriggerGateCheck={() => setIsGateCheckModalOpen(true)}
          />
        )}
        {activeTab === "environments" && <EnvironmentsTab project={project} />}
        {activeTab === "risk-rules" && <RiskRulesTab project={project} />}
        {activeTab === "members" && <MembersTab project={project} />}
        {activeTab === "settings" && <SettingsTab project={project} />}
      </div>

      {/* 5. Real Semgrep SAST / k6 Gate Evaluation Modal */}
      <GateCheckModal
        project={project}
        isOpen={isGateCheckModalOpen}
        onClose={() => setIsGateCheckModalOpen(false)}
      />
    </div>
  );
}
