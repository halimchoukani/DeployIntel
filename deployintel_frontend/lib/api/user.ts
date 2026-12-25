import { getAuthToken, performAutoLogout } from "@/lib/auth/session";

function getApiBaseUrl(): string {
    if (typeof window !== "undefined") {
        return "";
    }
    return (
        process.env.BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        "http://localhost:8080"
    );
}

export interface EditProfilePayload {
    firstName: string;
    lastName: string;
    phone?: string;
    avatarUrl?: string;
    company?: string;
    location?: string;
}

export interface ChangePasswordPayload {
    currentPassword: string;
    newPassword: string;
}

export async function changePassword(payload: ChangePasswordPayload): Promise<{ ok: boolean; message: string }> {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/api/v1/users/me/password`;
    const token = getAuthToken();
    if (!token) {
        performAutoLogout("unauthorized");
        throw new Error("No authentication token found");
    }
    const res = await fetch(url, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
        return { ok: false, message: (body as { message?: string }).message || "Failed to update password" };
    }
    return { ok: true, message: (body as { message?: string }).message || "Password updated successfully" };
}

export async function editProfile(payload: EditProfilePayload) {
    const baseUrl = getApiBaseUrl();
    const url = `${baseUrl}/api/v1/users/profile`;

    const token = getAuthToken();
    if (!token) {
        performAutoLogout("unauthorized");
        throw new Error("No authentication token found");
    }

    const res = await fetch(url, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload),
    });
    if (res.ok) {
        return true;
    } else {
        if (res.status === 401 || res.status === 403) {
            performAutoLogout("session_expired");
        }
        console.error("Failed to update profile");
        return false;
    }
}