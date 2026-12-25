"use client";

import React from "react";
import Link from "next/link";
import { Check, AlertTriangle, Clock, ShieldCheck, Ban } from "lucide-react";
import type { DeploymentSummary } from "@/lib/api/deployments";

type StepState = "done" | "warn" | "blocked" | "pending";

export function PipelineVerificationFlow({ latest }: { latest: DeploymentSummary | undefined }) {
  const analyzed = !!latest?.decision;
  const isBlocked = latest?.decision === "BLOCK" || latest?.decision === "OVERRIDE_BLOCK";
  const isReview = latest?.decision === "MANUAL_REVIEW";

  const steps: { id: number; label: string; sublabel: string; detail: string; state: StepState }[] = latest
    ? [
        {
          id: 1,
          label: "VERSION DIFF",
          sublabel: `${latest.sourceVersionNumber ?? "init"} → ${latest.targetVersionNumber ?? "head"}`,
          detail: latest.environment,
          state: "done",
        },
        {
          id: 2,
          label: "TESTS",
          sublabel: analyzed ? "Evaluated" : "Pending",
          detail: "Unit & integration",
          state: analyzed ? "done" : "pending",
        },
        {
          id: 3,
          label: "SECURITY",
          sublabel: analyzed ? (isBlocked && latest.riskLevel === "CRITICAL" ? "Critical found" : "Scanned") : "Pending",
          detail: "SAST & SCA rules",
          state: !analyzed ? "pending" : isBlocked && latest.riskLevel === "CRITICAL" ? "blocked" : "done",
        },
        {
          id: 4,
          label: "RISK SCORE",
          sublabel: latest.riskScore != null ? `${Math.round(Number(latest.riskScore))}/100 ${latest.riskLevel}` : "Pending",
          detail: "35/30/20/15 formula",
          state: !analyzed ? "pending" : isBlocked ? "blocked" : isReview ? "warn" : "done",
        },
        {
          id: 5,
          label: "AI ANALYSIS",
          sublabel: analyzed ? "Generated" : "Waiting",
          detail: "Advisory summary",
          state: analyzed ? "done" : "pending",
        },
        {
          id: 6,
          label: "FIREWALL",
          sublabel: latest.decision ?? latest.status,
          detail: latest.reviewedByEmail ? "Analyst reviewed" : "Auto gate",
          state: !analyzed ? "pending" : isBlocked ? "blocked" : isReview ? "warn" : "done",
        },
      ]
    : [
        { id: 1, label: "VERSION DIFF", sublabel: "—", detail: "Compare releases", state: "pending" },
        { id: 2, label: "TESTS", sublabel: "—", detail: "Unit & integration", state: "pending" },
        { id: 3, label: "SECURITY", sublabel: "—", detail: "SAST & SCA", state: "pending" },
        { id: 4, label: "RISK SCORE", sublabel: "—", detail: "Deterministic", state: "pending" },
        { id: 5, label: "AI ANALYSIS", sublabel: "—", detail: "Structured LLM", state: "pending" },
        { id: 6, label: "FIREWALL", sublabel: "—", detail: "ALLOW / BLOCK", state: "pending" },
      ];

  const circleClass = (state: StepState) => {
    switch (state) {
      case "done":
        return "bg-[#5850ec] text-white";
      case "warn":
        return "bg-amber-500 text-white";
      case "blocked":
        return "bg-red-500 text-white";
      default:
        return "bg-muted text-muted-foreground border border-card-border";
    }
  };

  return (
    <section className="mb-6 bg-card rounded-xl border border-card-border p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#5850ec]" />
            <h2 className="text-sm font-semibold text-foreground">Latest Pipeline Verification Flow</h2>
            {latest && (
              <Link
                href={`/deployments/${latest.id}`}
                className="text-[10px] font-mono text-accent bg-accent/10 px-1.5 py-0.5 rounded border border-accent/20 hover:underline"
              >
                {latest.projectName}
              </Link>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {latest
              ? `Live firewall progression for ${latest.sourceVersionNumber ?? "init"} → ${latest.targetVersionNumber ?? "candidate"} (${latest.environment})`
              : "Run your first deployment analysis to visualize live pipeline verification."}
          </p>
        </div>

        {latest?.decision && (
          <span
            className={`text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${
              isBlocked
                ? "bg-red-500/15 text-red-600 dark:text-red-400"
                : isReview
                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {latest.decision}
          </span>
        )}
      </div>

      <div className="flex items-start overflow-x-auto pb-1">
        {steps.map((step, idx) => (
          <React.Fragment key={step.id}>
            <div className="flex flex-col items-center flex-1 min-w-[100px]">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm ${circleClass(step.state)}`}>
                {step.state === "done" && <Check className="w-4 h-4" />}
                {step.state === "warn" && <AlertTriangle className="w-4 h-4" />}
                {step.state === "blocked" && <Ban className="w-4 h-4" />}
                {step.state === "pending" && <Clock className="w-4 h-4" />}
              </div>
              <div className="text-center mt-2 px-1">
                <p className="text-[10px] font-bold uppercase tracking-wide text-foreground">
                  {step.id}. {step.label}
                </p>
                <p className="text-[10px] mt-0.5 font-medium text-muted-foreground">{step.sublabel}</p>
                <p className="text-[10px] text-muted-foreground/80">{step.detail}</p>
              </div>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`flex-shrink-0 w-6 h-0.5 mt-4.5 mx-1 ${
                  step.state === "pending" ? "bg-card-border" : "bg-[#5850ec]"
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </section>
  );
}
