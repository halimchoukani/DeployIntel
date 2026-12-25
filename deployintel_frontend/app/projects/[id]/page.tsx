"use client";

import React, { useState, use, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useProject } from "@/hooks/use-projects";
import type { Project } from "@/lib/api/project";
import { ProjectHeader } from "@/components/projects/project-header";
import { ProjectKpis } from "@/components/projects/project-kpis";
import { OverviewTab } from "@/components/projects/tabs/overview-tab";
import { CommitsTab } from "@/components/projects/tabs/commits-tab";
import { DeploymentsTab } from "@/components/projects/tabs/deployments-tab";
import { InsightsTab } from "@/components/projects/tabs/insights-tab";
import { PoliciesTab } from "@/components/projects/tabs/policies-tab";
import { SettingsTab } from "@/components/projects/tabs/settings-tab";
import { ReleasesTab } from "@/components/projects/tabs/releases-tab";
import { EnvironmentsTab } from "@/components/projects/tabs/environments-tab";
import { TestHistoryTab } from "@/components/projects/tabs/test-history-tab";
import { MembersTab } from "@/components/projects/tabs/members-tab";
import { AnalysisModal } from "@/components/projects/analysis-modal";
import { GateCheckModal } from "@/components/projects/gate-check-modal";
import {
  Activity,
  GitCommit,
  Layers,
  Sparkles,
  Sliders,
  Settings,
  Tag,
  Box,
  History,
  Users,
} from "lucide-react";

const VALID_TABS = [
  "overview",
  "commits",
  "deployments",
  "releases",
  "test-history",
  "environments",
  "insights",
  "policies",
  "members",
  "settings",
];

const FALLBACK_CREATED_AT = new Date(Date.now() - 30 * 86400000).toISOString();
const FALLBACK_UPDATED_AT = new Date(Date.now() - 1000 * 60 * 18).toISOString();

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
  const router = useRouter();

  const { data: liveProject, isLoading, error } = useProject(id);
  const urlTab = useSyncExternalStore(emptySubscribe, getUrlTabSnapshot, () => null);
  const [selectedTab, setSelectedTab] = useState<string | null>(null);
  const activeTab = selectedTab ?? urlTab ?? "overview";
  const setActiveTab = setSelectedTab;
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState<boolean>(false);
  const [isGateCheckModalOpen, setIsGateCheckModalOpen] = useState<boolean>(false);

  // Fallback project for design preview
  const project: Project = liveProject || {
    id: id || "proj-dev-01",
    name: "Checkout Core Service",
    description:
      "High-throughput microservice handling customer transactions, payment gateways, and tokenized authorization.",
    repositoryUrl: "https://github.com/deployintel/checkout-engine",
    defaultBranch: "main",
    language: "TypeScript",
    ownerId: "user-1",
    status: "ACTIVE",
    createdAt: FALLBACK_CREATED_AT,
    updatedAt: FALLBACK_UPDATED_AT,
  };

  const tabs = [
    { id: "overview", label: "Overview & Health", icon: Activity },
    { id: "commits", label: "Commits", icon: GitCommit, count: 8 },
    { id: "deployments", label: "Deployments", icon: Layers, count: 5 },
    { id: "releases", label: "Releases", icon: Tag },
    { id: "test-history", label: "Test History", icon: History },
    { id: "environments", label: "Test Environments", icon: Box },
    { id: "insights", label: "AI Blast Radius", icon: Sparkles },
    { id: "policies", label: "Gate Guardrails", icon: Sliders },
    { id: "members", label: "Team & Members", icon: Users },
    { id: "settings", label: "CI/CD & Settings", icon: Settings },
  ];

  if (isLoading) {
    return (
      <div className="px-8 py-12 max-w-[1400px]">
        <div className="flex flex-col items-center justify-center py-24 gap-3">
          <div className="w-8 h-8 border-3 border-card-border border-t-[#5850ec] rounded-full animate-spin" />
          <p className="text-xs text-muted-foreground font-medium">Loading project telemetry & gate policies…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-8 py-8 max-w-[1400px] mx-auto min-h-screen">
      {/* 1. Project Hero Header */}
      <ProjectHeader
        project={project}
        onRunAnalysis={() => setIsAnalysisModalOpen(true)}
        onTriggerGateCheck={() => setIsGateCheckModalOpen(true)}
      />

      {/* 2. Key Performance Indicators */}
      <ProjectKpis
        riskScore={18}
        approvalRate="97.4%"
        mttv="1.8s"
        activePolicies={5}
      />

      {/* 3. Navigation Tabs */}
      <div className="border-b border-card-border mb-6 flex items-center justify-between gap-4 overflow-x-auto scrollbar-none">
        <div className="flex items-center gap-1 -mb-px">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 py-3 px-4 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? "border-[#5850ec] dark:border-indigo-400 text-[#5850ec] dark:text-indigo-400"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-zinc-400"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-[#5850ec] dark:text-indigo-400" : "text-muted-foreground"}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive ? "bg-indigo-50 dark:bg-indigo-950/60 text-[#5850ec] dark:text-indigo-400" : "bg-muted text-muted-foreground border border-card-border"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live sync indicator */}
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground pb-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>Real-time telemetry connected</span>
        </div>
      </div>

      {/* 4. Active Tab Content */}
      <div className="animate-in fade-in duration-150">
        {activeTab === "overview" && (
          <OverviewTab
            project={project}
            onOpenAnalysis={() => setIsAnalysisModalOpen(true)}
            onNavigateToTab={(tab) => setActiveTab(tab)}
          />
        )}
        {activeTab === "commits" && (
          <CommitsTab
            project={project}
            onRunAnalysis={() => setIsAnalysisModalOpen(true)}
          />
        )}
        {activeTab === "deployments" && <DeploymentsTab project={project} />}
        {activeTab === "releases" && (
          <ReleasesTab
            project={project}
            onNavigateToTestHistory={() => setActiveTab("test-history")}
          />
        )}
        {activeTab === "test-history" && (
          <TestHistoryTab
            project={project}
            onTriggerGateCheck={() => setIsGateCheckModalOpen(true)}
          />
        )}
        {activeTab === "environments" && <EnvironmentsTab project={project} />}
        {activeTab === "insights" && <InsightsTab project={project} />}
        {activeTab === "policies" && <PoliciesTab project={project} />}
        {activeTab === "members" && <MembersTab project={project} />}
        {activeTab === "settings" && <SettingsTab project={project} />}
      </div>

      {/* 5. Interactive Gate Analysis Simulator Modal */}
      <AnalysisModal
        project={project}
        isOpen={isAnalysisModalOpen}
        onClose={() => setIsAnalysisModalOpen(false)}
      />

      {/* 6. Real Semgrep SAST Gate Evaluation Modal */}
      <GateCheckModal
        project={project}
        isOpen={isGateCheckModalOpen}
        onClose={() => setIsGateCheckModalOpen(false)}
      />
    </div>
  );
}