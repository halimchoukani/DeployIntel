import { getAuthToken, performAutoLogout } from "@/lib/auth/session";

export type NotificationType =
  | "DEPLOYMENT_BLOCKED"
  | "DEPLOYMENT_APPROVED"
  | "MANUAL_REVIEW_REQUIRED"
  | "ANALYSIS_COMPLETED"
  | "OVERRIDE_RECORDED"
  | "SECURITY_ALERT"
  | "RELEASE_CREATED"
  | "TEST_COMPLETED"
  | "TEST_FAILED"
  | "MEMBER_ADDED"
  | "MEMBER_INVITED"
  | "MEMBER_ROLE_UPDATED"
  | "MEMBER_REMOVED"
  | "MEMBER_JOINED";

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

function authHeaders(): HeadersInit {
  const token = getAuthToken();
  if (!token) {
    performAutoLogout("unauthorized");
    throw new Error("No authentication token found");
  }
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function fetchNotifications(): Promise<NotificationsResponse> {
  const res = await fetch("/api/v1/notifications", { headers: authHeaders() });
  if (!res.ok) {
    if (res.status === 401) performAutoLogout("session_expired");
    throw new Error(`Failed to fetch notifications (${res.status})`);
  }
  return res.json() as Promise<NotificationsResponse>;
}

export async function markNotificationRead(id: string): Promise<void> {
  const res = await fetch(`/api/v1/notifications/${id}/read`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to mark notification read (${res.status})`);
  }
}

export async function markAllNotificationsRead(): Promise<void> {
  const res = await fetch("/api/v1/notifications/read-all", {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to mark all notifications read (${res.status})`);
  }
}
