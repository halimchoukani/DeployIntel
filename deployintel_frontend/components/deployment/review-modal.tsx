"use client";

import React, { useState } from "react";
import { X, ShieldAlert } from "lucide-react";

interface ReviewModalProps {
  mode: "APPROVE" | "BLOCK" | "OVERRIDE_ALLOW" | "OVERRIDE_BLOCK";
  isOpen: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

const LABELS: Record<ReviewModalProps["mode"], { title: string; subtitle: string; cta: string; required: boolean; btn: string }> = {
  APPROVE: {
    title: "Approve Deployment",
    subtitle: "Authorize this candidate version to proceed to production.",
    cta: "Confirm ALLOW",
    required: false,
    btn: "bg-emerald-600 hover:bg-emerald-700 text-white",
  },
  BLOCK: {
    title: "Block Deployment",
    subtitle: "A justification reason is required to block this release (BR09).",
    cta: "Confirm BLOCK",
    required: true,
    btn: "bg-red-600 hover:bg-red-700 text-white",
  },
  OVERRIDE_ALLOW: {
    title: "Override → ALLOW",
    subtitle: "Overrides require SECURITY_ANALYST or ADMIN role and a mandatory justification (BR10).",
    cta: "Record Override (ALLOW)",
    required: true,
    btn: "bg-amber-600 hover:bg-amber-700 text-white",
  },
  OVERRIDE_BLOCK: {
    title: "Override → BLOCK",
    subtitle: "Overrides require SECURITY_ANALYST or ADMIN role and a mandatory justification (BR10).",
    cta: "Record Override (BLOCK)",
    required: true,
    btn: "bg-red-700 hover:bg-red-800 text-white",
  },
};

export function ReviewModal({ mode, isOpen, isSubmitting, error, onClose, onSubmit }: ReviewModalProps) {
  const [reason, setReason] = useState("");
  if (!isOpen) return null;
  const meta = LABELS[mode];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/60 backdrop-blur-xs">
      <div className="bg-card text-foreground border border-card-border rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#5850ec]" />
            <div>
              <h3 className="text-base font-bold text-foreground">{meta.title}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{meta.subtitle}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-muted text-muted-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Justification {meta.required ? <span className="text-red-500">*</span> : "(optional)"}
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={4}
            placeholder="Explain your decision for the audit trail..."
            className="w-full rounded-xl border border-card-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#5850ec]"
          />
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-card-border text-xs font-semibold text-foreground hover:bg-muted"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting || (meta.required && !reason.trim())}
            onClick={() => onSubmit(reason.trim())}
            className={`px-4 py-2 rounded-xl text-xs font-semibold disabled:opacity-50 ${meta.btn}`}
          >
            {isSubmitting ? "Submitting..." : meta.cta}
          </button>
        </div>
      </div>
    </div>
  );
}
