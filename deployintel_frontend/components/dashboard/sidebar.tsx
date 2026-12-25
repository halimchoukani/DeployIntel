"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useProjects } from "@/hooks/use-projects";
import { useDeployments } from "@/hooks/use-deployments";
import {
  LayoutDashboard,
  PieChart,
  FolderGit2,
  ShieldCheck,
  Sparkles,
  History,
  Settings,
  Users,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { label: "Overview", href: "/overview", icon: <PieChart className="w-4 h-4" /> },
  { label: "Dashboard", href: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: "Projects", href: "/projects", icon: <FolderGit2 className="w-4 h-4" /> },
  { label: "Deployments", href: "/deployments", icon: <ShieldCheck className="w-4 h-4" /> },
  { label: "AI Analyses", href: "/analyses", icon: <Sparkles className="w-4 h-4" /> },
  { label: "History & Audit", href: "/history", icon: <History className="w-4 h-4" /> },
  { label: "Settings", href: "/settings", icon: <Settings className="w-4 h-4" /> },
];

const adminNavItems = [
  { label: "KPI Overview", href: "/admin", icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: "Users Directory", href: "/admin/users", icon: <Users className="w-4 h-4" /> },
  { label: "Projects Control", href: "/admin/projects", icon: <FolderGit2 className="w-4 h-4" /> },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: user } = useAuthUser();
  const { data: projects } = useProjects();
  const { data: deployments } = useDeployments();
  const isAdmin = user?.role === "ADMIN";

  const needsAttentionCount = (deployments ?? []).filter(
    (d) => d.decision === "BLOCK" || d.decision === "MANUAL_REVIEW"
  ).length;

  return (
    <aside className="fixed left-0 top-0 h-screen w-[220px] bg-sidebar-bg border-r border-sidebar-border flex flex-col z-30">
      {/* Logo */}
      <Link href="/overview" className="flex items-center gap-2.5 px-5 py-4 border-b border-sidebar-border">
        <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shadow-sm">
          <svg viewBox="0 0 20 20" fill="white" className="w-4 h-4">
            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
          </svg>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-bold text-foreground tracking-tight">DeployIntel</span>
          <span className="text-[10px] font-semibold text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">v1.0</span>
        </div>
      </Link>

      {/* Nav */}
      <nav className="flex-1 px-3 py-3 overflow-y-auto space-y-4">
        <div>
          <ul className="space-y-0.5">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/dashboard" && (pathname?.startsWith(`${item.href}/`) ?? false));
              const badge =
                item.href === "/projects" && projects
                  ? projects.length
                  : item.href === "/deployments" && needsAttentionCount > 0
                  ? needsAttentionCount
                  : null;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all group ${
                      isActive
                        ? "bg-accent text-accent-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    }`}
                  >
                    <span className={isActive ? "text-accent-foreground" : "text-muted-foreground"}>
                      {item.icon}
                    </span>
                    <span className="flex-1 font-medium">{item.label}</span>
                    {badge !== null && (
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                          isActive
                            ? "bg-accent-foreground/20 text-accent-foreground"
                            : item.href === "/deployments"
                            ? "bg-destructive/15 text-destructive"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Administration Section (Only visible for ADMIN users) */}
        {isAdmin && (
          <div className="pt-2 border-t border-sidebar-border">
            <div className="px-3 mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">
                Administration
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" title="Admin Active" />
            </div>
            <ul className="space-y-0.5">
              {adminNavItems.map((item) => {
                const isActive =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname?.startsWith(item.href) ?? false;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all group ${
                        isActive
                          ? "bg-muted text-foreground shadow-sm font-semibold"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <span className={isActive ? "text-foreground" : "text-muted-foreground"}>
                        {item.icon}
                      </span>
                      <span className="flex-1 font-medium text-xs">{item.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </nav>
    </aside>
  );
}
