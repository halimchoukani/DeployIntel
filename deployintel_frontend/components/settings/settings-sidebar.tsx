"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { User, Sliders, History, FolderGit2 } from "lucide-react";

const accountLinks = [
  { name: "Profile", href: "/settings/profile", icon: User },
];

const workspaceLinks = [
  { name: "Risk Rules", href: "/analyses", icon: Sliders },
  { name: "Audit Log", href: "/history", icon: History },
  { name: "Projects", href: "/projects", icon: FolderGit2 },
];

export function SettingsSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-[220px] shrink-0 pt-6 px-4 border-r border-card-border bg-background">
      <div className="mb-6">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 px-2.5">
          Account
        </h3>
        <ul className="space-y-0.5">
          {accountLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname?.startsWith(link.href) ?? false;
            return (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-ring" : "text-muted-foreground/70"}`} />
                  <span className="flex-1">{link.name}</span>
                  {isActive && <span className="w-1.5 h-1.5 rounded-full bg-ring" />}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-2 px-2.5">
          Workspace
        </h3>
        <ul className="space-y-0.5">
          {workspaceLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname?.startsWith(link.href) ?? false;
            return (
              <li key={link.name}>
                <Link
                  href={link.href}
                  className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? "text-ring" : "text-muted-foreground/70"}`} />
                  <span className="flex-1">{link.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
