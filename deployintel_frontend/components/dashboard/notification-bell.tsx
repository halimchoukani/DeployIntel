"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCheck,
  Tag,
  CheckCircle2,
  Ban,
  AlertTriangle,
  Users,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";
import type { NotificationItem, NotificationType } from "@/lib/api/notifications";

function getMeta(type: NotificationType): { icon: React.ReactNode; bg: string } {
  switch (type) {
    case "RELEASE_CREATED":
      return { icon: <Tag className="w-3.5 h-3.5 text-indigo-500" />, bg: "bg-indigo-500/10" };
    case "TEST_COMPLETED":
    case "DEPLOYMENT_APPROVED":
      return { icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />, bg: "bg-emerald-500/10" };
    case "TEST_FAILED":
    case "DEPLOYMENT_BLOCKED":
      return { icon: <Ban className="w-3.5 h-3.5 text-red-500" />, bg: "bg-red-500/10" };
    case "MANUAL_REVIEW_REQUIRED":
    case "OVERRIDE_RECORDED":
      return { icon: <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />, bg: "bg-amber-500/10" };
    case "SECURITY_ALERT":
      return { icon: <ShieldAlert className="w-3.5 h-3.5 text-red-500" />, bg: "bg-red-500/10" };
    case "MEMBER_ADDED":
    case "MEMBER_INVITED":
    case "MEMBER_ROLE_UPDATED":
    case "MEMBER_REMOVED":
    case "MEMBER_JOINED":
      return { icon: <Users className="w-3.5 h-3.5 text-blue-500" />, bg: "bg-blue-500/10" };
    default:
      return { icon: <Sparkles className="w-3.5 h-3.5 text-[#5850ec]" />, bg: "bg-accent/10" };
  }
}

function targetHref(n: NotificationItem): string | null {
  if (!n.entityType || !n.entityId) return null;
  if (n.entityType === "DEPLOYMENT") return `/deployments/${n.entityId}`;
  if (n.entityType === "PROJECT") {
    if (n.type === "RELEASE_CREATED") return `/projects/${n.entityId}?tab=releases`;
    if (n.type === "TEST_COMPLETED" || n.type === "TEST_FAILED") return `/projects/${n.entityId}?tab=test-history`;
    if (n.type.startsWith("MEMBER_")) return `/projects/${n.entityId}?tab=members`;
    return `/projects/${n.entityId}`;
  }
  return null;
}

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { items, unreadCount, isLoading, markRead, markAllRead } = useNotifications();

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  const handleOpenItem = (n: NotificationItem) => {
    if (!n.read) {
      markRead.mutate(n.id);
    }
    const href = targetHref(n);
    setOpen(false);
    if (href) router.push(href);
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Notifications"
        className="relative w-8 h-8 rounded-lg border border-card-border bg-card hover:bg-muted flex items-center justify-center text-foreground transition-colors"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center leading-none">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-[360px] max-w-[90vw] bg-card border border-card-border rounded-2xl shadow-xl overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-card-border">
            <div>
              <h3 className="text-xs font-bold text-foreground">Notifications</h3>
              <p className="text-[10px] text-muted-foreground">
                {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                disabled={markAllRead.isPending}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-card-border">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">Loading...</div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center space-y-1">
                <Bell className="w-5 h-5 text-muted-foreground mx-auto opacity-60" />
                <p className="text-xs font-semibold text-foreground">No notifications yet</p>
                <p className="text-[11px] text-muted-foreground">
                  Updates for releases, tests, and team members appear here.
                </p>
              </div>
            ) : (
              items.map((n) => {
                const meta = getMeta(n.type);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => handleOpenItem(n)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-muted/60 transition-colors ${
                      !n.read ? "bg-accent/5" : ""
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.bg}`}>
                      {meta.icon}
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-start justify-between gap-2">
                        <p className={`text-xs leading-snug ${!n.read ? "font-bold text-foreground" : "font-medium text-foreground"}`}>
                          {n.title}
                        </p>
                        {!n.read && <span className="w-2 h-2 rounded-full bg-accent shrink-0 mt-1" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 whitespace-pre-line">
                        {n.message}
                      </p>
                      <p className="text-[10px] text-muted-foreground/80">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
