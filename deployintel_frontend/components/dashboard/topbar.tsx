"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthUser } from "@/hooks/use-auth-user";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { NotificationBell } from "@/components/dashboard/notification-bell";

function getBreadcrumb(pathname: string | null): { section: string; page: string } {
  if (!pathname) return { section: "DeployIntel", page: "Workspace" };
  if (pathname.startsWith("/admin")) {
    const page =
      pathname === "/admin"
        ? "Platform Overview"
        : pathname.startsWith("/admin/users")
        ? "User Management"
        : pathname.startsWith("/admin/projects")
        ? "Project Management"
        : "Console";
    return { section: "Administration", page };
  }
  if (pathname.startsWith("/overview")) return { section: "Workspace", page: "Overview" };
  if (pathname.startsWith("/dashboard")) return { section: "Workspace", page: "Dashboard" };
  if (pathname.startsWith("/deployments/")) return { section: "Deployments", page: "Firewall Analysis" };
  if (pathname.startsWith("/deployments")) return { section: "Firewall", page: "Deployments" };
  if (pathname.startsWith("/analyses")) return { section: "Intelligence", page: "AI Analyses & Rules" };
  if (pathname.startsWith("/history")) return { section: "Compliance", page: "History & Audit Log" };
  if (pathname.startsWith("/projects/new")) return { section: "Projects", page: "New Project" };
  if (pathname.startsWith("/projects/")) return { section: "Projects", page: "Project Details" };
  if (pathname.startsWith("/projects")) return { section: "Workspace", page: "Projects" };
  if (pathname.startsWith("/settings")) return { section: "Account", page: "Settings" };
  return { section: "DeployIntel", page: "Workspace" };
}

export function DashboardTopbar() {
  const pathname = usePathname();
  const { data: user } = useAuthUser();
  const crumb = getBreadcrumb(pathname);

  let displayName = "Loading...";
  let initials = "--";

  if (user) {
    if (user.firstName || user.lastName) {
      displayName = `${user.firstName || ""} ${user.lastName || ""}`.trim();
      initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || "U";
    } else {
      const prefix = user.email.split("@")[0];
      displayName = prefix.charAt(0).toUpperCase() + prefix.slice(1);
      initials = prefix.substring(0, 2).toUpperCase();
    }
  }

  return (
    <header className="fixed top-0 left-[220px] right-0 h-14 bg-topbar-bg border-b border-topbar-border flex items-center justify-between px-6 z-20 transition-colors">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground font-medium">{crumb.section}</span>
        <span className="text-muted-foreground/50">/</span>
        <span className="text-foreground font-semibold tracking-tight">{crumb.page}</span>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <NotificationBell />
        <ThemeToggle />

        <div className="h-4 w-px bg-card-border" />

        <Link href="/settings/profile" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center text-white text-[11px] font-bold overflow-hidden shadow-2xs">
            {user?.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={user.avatarUrl} alt={displayName} className="w-full h-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-foreground group-hover:text-accent transition-colors truncate max-w-[140px]">
              {displayName}
            </span>
            {user?.role && user.role !== "DEVELOPER" && (
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-accent/10 text-accent border border-accent/20">
                {user.role.replace("_", " ")}
              </span>
            )}
          </div>
        </Link>
      </div>
    </header>
  );
}
