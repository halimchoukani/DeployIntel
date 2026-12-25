"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { Project, ProjectRole } from "@/lib/api/project";
import {
  GitBranch,
  ExternalLink,
  Settings,
  Play,
  Check,
  Copy,
  Activity,
  ShieldCheck,
  Crown,
  Wrench,
  Code2,
  Eye,
} from "lucide-react";

const ROLE_BADGE: Record<ProjectRole, { label: string; className: string; icon: React.ReactNode }> = {
  OWNER: { label: "Owner", className: "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20", icon: <Crown className="w-3 h-3" /> },
  MAINTAINER: { label: "Maintainer", className: "bg-info/10 text-info border-info/20", icon: <Wrench className="w-3 h-3" /> },
  DEVELOPER: { label: "Developer", className: "bg-success/10 text-success border-success/20", icon: <Code2 className="w-3 h-3" /> },
  VIEWER: { label: "Viewer", className: "bg-muted text-muted-foreground border-card-border", icon: <Eye className="w-3 h-3" /> },
};

interface ProjectHeaderProps {
  project: Project;
  lastEvaluatedAt?: string | null;
  onTriggerGateCheck: () => void;
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f7df1e",
  Python: "#3776ab",
  Java: "#b07219",
  Go: "#00ADD8",
  Rust: "#dea584",
  "C#": "#178600",
  "C++": "#f34b7d",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
};

export function ProjectHeader({ project, lastEvaluatedAt, onTriggerGateCheck }: ProjectHeaderProps) {
  const [copiedId, setCopiedId] = useState(false);

  function copyProjectId() {
    navigator.clipboard.writeText(project.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  const shortRepo = project.repositoryUrl
    ? project.repositoryUrl.replace(/^https?:\/\/github\.com\//, "")
    : "github.com/repository";

  const langColor = (project.language && LANG_COLORS[project.language]) || "#94a3b8";
  const isArchived = project.status === "ARCHIVED";

  return (
    <div className="bg-card border-b border-card-border -mx-8 -mt-8 px-8 pt-8 pb-6 mb-6 shadow-xs">
      {/* Breadcrumb & Status */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Link href="/projects" className="hover:text-foreground transition-colors">
            Projects
          </Link>
          <span className="text-muted-foreground/50">/</span>
          <span className="text-foreground font-semibold">{project.name}</span>
          <span className="mx-1 text-muted-foreground/50">•</span>
          {isArchived ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-muted text-muted-foreground border border-card-border">
              <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground" />
              Archived
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-success/10 text-success border border-success/20">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              Active
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={copyProjectId}
          title="Click to copy Project ID"
          className="flex items-center gap-1.5 text-[11px] font-mono text-muted-foreground hover:text-foreground bg-muted hover:bg-muted/80 border border-card-border px-2.5 py-1 rounded-lg transition-all"
        >
          <span className="text-muted-foreground/50">ID:</span>
          <span>{project.id.length > 12 ? `${project.id.slice(0, 10)}...` : project.id}</span>
          {copiedId ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3 text-muted-foreground" />}
        </button>
      </div>

      {/* Main Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center text-accent shadow-xs">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground tracking-tight">{project.name}</h1>
              <p className="text-xs text-muted-foreground max-w-2xl line-clamp-1 mt-0.5">
                {project.description || "Deployment risk analysis, automated security gates, and release tracking."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs text-muted-foreground">
            <a
              href={project.repositoryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-ring bg-muted border border-card-border hover:border-ring/50 px-2.5 py-1 rounded-lg transition-colors font-medium text-foreground"
            >
              <span>{shortRepo}</span>
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>

            <span className="inline-flex items-center gap-1.5 bg-muted border border-card-border px-2.5 py-1 rounded-lg text-foreground font-mono text-[11px]">
              <GitBranch className="w-3.5 h-3.5 text-muted-foreground" />
              {project.defaultBranch || "main"}
            </span>

            {project.language && (
              <span className="inline-flex items-center gap-1.5 bg-muted border border-card-border px-2.5 py-1 rounded-lg text-foreground font-medium text-[11px]">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: langColor }} />
                {project.language}
              </span>
            )}

            {project.currentUserRole && ROLE_BADGE[project.currentUserRole] && (
              <span className={`inline-flex items-center gap-1.5 border px-2.5 py-1 rounded-lg text-[11px] font-semibold ${ROLE_BADGE[project.currentUserRole].className}`}>
                {ROLE_BADGE[project.currentUserRole].icon}
                {ROLE_BADGE[project.currentUserRole].label}
              </span>
            )}

            {lastEvaluatedAt && (
              <span className="text-muted-foreground text-xs hidden sm:inline">
                Last evaluated: <span className="text-foreground font-medium">{new Date(lastEvaluatedAt).toLocaleString()}</span>
              </span>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start md:self-center">
          <Link
            href={`/projects/${project.id}/edit`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground bg-card hover:bg-muted border border-card-border px-3.5 py-2 rounded-xl transition-all"
          >
            <Settings className="w-3.5 h-3.5 text-muted-foreground" />
            Edit
          </Link>
          <Link
            href="/deployments"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent bg-accent/10 hover:bg-accent/15 border border-accent/20 px-3.5 py-2 rounded-xl transition-all"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            Firewall Analysis
          </Link>
          <button
            type="button"
            onClick={onTriggerGateCheck}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-foreground bg-accent hover:bg-accent-hover px-4 py-2 rounded-xl transition-all shadow-sm"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Run Gate Check
          </button>
        </div>
      </div>
    </div>
  );
}
