"use client";

import React, { useState, useRef } from "react";
import { useAuthUser } from "@/hooks/use-auth-user";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  User as UserIcon,
  Save,
  LogOut,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Upload,
} from "lucide-react";
import { editProfile, changePassword } from "@/lib/api/user";
import { uploadToCloudinary } from "@/lib/api/cloudinary";
import { clearAuthSession } from "@/lib/auth/session";
import { ThemeSelector } from "@/components/ui/theme-toggle";

interface ProfileUser {
  id?: string;
  email?: string;
  role?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
  company?: string;
  location?: string;
  githubConnected?: boolean;
}

function getInitialFormData(user: ProfileUser | undefined) {
  return {
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    phone: user?.phone || "",
    avatarUrl: user?.avatarUrl || "",
    company: user?.company || "",
    location: user?.location || "",
  };
}

function formatRole(role?: string): string {
  switch (role) {
    case "ADMIN":
      return "Administrator";
    case "SECURITY_ANALYST":
      return "Security Analyst";
    case "DEVOPS":
      return "DevOps Engineer";
    case "DEVELOPER":
      return "Developer";
    default:
      return role || "Developer";
  }
}

export default function ProfilePage() {
  const { data: user, isLoading } = useAuthUser();

  if (isLoading) {
    return (
      <div className="p-8 flex justify-center items-center h-[50vh]">
        <div className="w-7 h-7 border-3 border-card-border border-t-ring rounded-full animate-spin" />
      </div>
    );
  }

  return <ProfileContent key={user?.id || user?.email || "profile"} user={user} />;
}

function ProfileContent({ user }: { user: ProfileUser | undefined }) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState(() => getInitialFormData(user));
  const [isSaving, setIsSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [isChangingPw, setIsChangingPw] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setProfileFeedback({ ok: false, message: "First name and last name are required." });
      return;
    }
    setIsSaving(true);
    try {
      const ok = await editProfile({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim() || undefined,
        avatarUrl: formData.avatarUrl || undefined,
        company: formData.company.trim() || undefined,
        location: formData.location.trim() || undefined,
      });
      if (ok) {
        queryClient.invalidateQueries({ queryKey: ["auth_user"] });
        setProfileFeedback({ ok: true, message: "Profile updated successfully." });
      } else {
        setProfileFeedback({ ok: false, message: "Failed to update profile. Please try again." });
      }
    } catch (err: unknown) {
      setProfileFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to update profile.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetProfile = () => {
    setFormData(getInitialFormData(user));
    setProfileFeedback(null);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setProfileFeedback({ ok: false, message: "Avatar image must be smaller than 2MB." });
      return;
    }
    if (!file.type.startsWith("image/")) {
      setProfileFeedback({ ok: false, message: "Please select a valid image file." });
      return;
    }

    setIsUploadingAvatar(true);
    setProfileFeedback(null);
    try {
      const url = await uploadToCloudinary(file);
      setFormData((prev) => ({ ...prev, avatarUrl: url }));
    } catch (err: unknown) {
      setProfileFeedback({
        ok: false,
        message: err instanceof Error ? err.message : "Failed to upload avatar.",
      });
    } finally {
      setIsUploadingAvatar(false);
      if (avatarInputRef.current) avatarInputRef.current.value = "";
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwFeedback(null);
    if (!currentPassword || newPassword.length < 8) {
      setPwFeedback({ ok: false, message: "Enter your current password and a new password (min 8 characters)." });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwFeedback({ ok: false, message: "New password and confirmation do not match." });
      return;
    }
    setIsChangingPw(true);
    try {
      const res = await changePassword({ currentPassword, newPassword });
      setPwFeedback(res);
      if (res.ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setIsChangingPw(false);
    }
  };

  const handleSignOut = () => {
    clearAuthSession();
    router.replace("/login");
  };

  const fullName = `${formData.firstName} ${formData.lastName}`.trim() || user?.email || "Account";

  return (
    <div className="p-6 lg:p-8 max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Profile Settings</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Update your personal details, appearance, and account password.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign out
        </button>
      </div>

      {/* Personal Information Form */}
      <form onSubmit={handleSaveProfile} className="bg-card rounded-2xl border border-card-border p-6 space-y-6">
        {/* Avatar Row */}
        <div className="flex items-center gap-5 pb-5 border-b border-card-border">
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
          />
          <div className="w-16 h-16 rounded-2xl bg-muted border border-card-border overflow-hidden flex items-center justify-center shrink-0">
            {isUploadingAvatar ? (
              <div className="w-5 h-5 border-2 border-muted-foreground border-t-ring rounded-full animate-spin" />
            ) : formData.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={formData.avatarUrl} alt={fullName} className="w-full h-full object-cover" />
            ) : (
              <UserIcon className="w-7 h-7 text-muted-foreground" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-foreground truncate">{fullName}</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-accent/10 text-accent border border-accent/20">
                {formatRole(user?.role)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">JPG, GIF, or PNG. Max 2MB.</p>
            <div className="flex items-center gap-3 mt-2.5">
              <button
                type="button"
                disabled={isUploadingAvatar}
                onClick={() => avatarInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-muted hover:bg-muted/80 disabled:opacity-50 text-foreground text-xs font-semibold rounded-lg transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                {isUploadingAvatar ? "Uploading..." : "Change photo"}
              </button>
              {formData.avatarUrl && (
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, avatarUrl: "" }))}
                  className="text-xs font-medium text-destructive hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField
            label="First Name"
            value={formData.firstName}
            onChange={(v) => setFormData({ ...formData, firstName: v })}
            required
          />
          <InputField
            label="Last Name"
            value={formData.lastName}
            onChange={(v) => setFormData({ ...formData, lastName: v })}
            required
          />
          <InputField label="Email" value={user?.email || ""} readOnly />
          <InputField label="Role" value={formatRole(user?.role)} readOnly />
          <InputField
            label="Company"
            value={formData.company}
            onChange={(v) => setFormData({ ...formData, company: v })}
            placeholder="e.g. DeployIntel"
          />
          <InputField
            label="Location"
            value={formData.location}
            onChange={(v) => setFormData({ ...formData, location: v })}
            placeholder="e.g. Paris, France"
          />
          <InputField
            label="Phone"
            value={formData.phone}
            onChange={(v) => setFormData({ ...formData, phone: v })}
            placeholder="Optional"
          />
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
              GitHub Integration
            </label>
            <div className="h-10 px-3 flex items-center justify-between bg-input-bg border border-input-border rounded-lg text-sm">
              <span className={user?.githubConnected ? "text-foreground font-medium" : "text-muted-foreground"}>
                {user?.githubConnected ? "Connected" : "Not connected"}
              </span>
              {user?.githubConnected && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
            </div>
          </div>
        </div>

        {profileFeedback && (
          <div
            className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border ${
              profileFeedback.ok
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                : "bg-destructive/10 text-destructive border-destructive/20"
            }`}
          >
            {profileFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {profileFeedback.message}
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-card-border">
          <button
            type="button"
            onClick={handleResetProfile}
            className="px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Reset
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#5850ec] hover:bg-[#4d44e7] disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            {isSaving ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>

      {/* Appearance */}
      <div className="bg-card rounded-2xl border border-card-border p-6 space-y-3">
        <div>
          <h3 className="text-base font-bold text-foreground">Appearance</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Choose how DeployIntel looks on your device.</p>
        </div>
        <ThemeSelector />
      </div>

      {/* Password */}
      <form onSubmit={handleChangePassword} className="bg-card rounded-2xl border border-card-border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#5850ec]" />
          <div>
            <h3 className="text-base font-bold text-foreground">Change Password</h3>
            <p className="text-xs text-muted-foreground">Minimum 8 characters.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <InputField
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={setCurrentPassword}
          />
          <InputField
            label="New Password"
            type="password"
            value={newPassword}
            onChange={setNewPassword}
          />
          <InputField
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={setConfirmPassword}
          />
        </div>

        {pwFeedback && (
          <div
            className={`flex items-center gap-2 text-xs font-medium px-3 py-2 rounded-lg border ${
              pwFeedback.ok
                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                : "bg-destructive/10 text-destructive border-destructive/20"
            }`}
          >
            {pwFeedback.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            {pwFeedback.message}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isChangingPw}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#5850ec] hover:bg-[#4d44e7] disabled:opacity-50 text-white text-xs font-semibold transition-colors"
          >
            {isChangingPw ? "Updating..." : "Update password"}
          </button>
        </div>
      </form>
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly = false,
  required = false,
}: {
  label: string;
  value: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </label>
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        required={required}
        placeholder={placeholder}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        className={`w-full h-10 px-3 bg-input-bg border border-input-border rounded-lg text-sm outline-none transition-all ${
          readOnly
            ? "text-muted-foreground cursor-default"
            : "text-foreground focus:border-ring focus:ring-1 focus:ring-ring/20"
        }`}
      />
    </div>
  );
}
