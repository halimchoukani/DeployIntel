import { getAuthToken, performAutoLogout } from "@/lib/auth/session";

export type DeploymentDecision =
  | "ALLOW"
  | "BLOCK"
  | "MANUAL_REVIEW"
  | "RETEST"
  | "OVERRIDE_ALLOW"
  | "OVERRIDE_BLOCK";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface DeploymentSummary {
  id: string;
  projectId: string;
  projectName: string;
  sourceVersionId: string | null;
  sourceVersionNumber: string | null;
  sourceCommitSha: string | null;
  targetVersionId: string | null;
  targetVersionNumber: string | null;
  targetCommitSha: string | null;
  environment: string;
  status: string;
  decision: DeploymentDecision | null;
  riskScore: number | null;
  riskLevel: RiskLevel | null;
  decisionReason: string | null;
  branch: string | null;
  createdByEmail: string | null;
  reviewedByEmail: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
}

export interface VersionDiffResponse {
  id: string;
  deploymentId: string;
  filesAdded: number;
  filesDeleted: number;
  filesModified: number;
  linesAdded: number;
  linesDeleted: number;
  changedModules: string[];
  sensitiveModules: string[];
  changedFiles: string[];
  diffSummary: string;
}

export interface DeploymentRiskResponse {
  deploymentId: string;
  securityRisk: number;
  testRisk: number;
  performanceRisk: number;
  regressionRisk: number;
  finalScore: number;
  riskLevel: RiskLevel;
  suggestedDecision: DeploymentDecision | null;
  reason: string | null;
  ruleVersion: string;
  securityWeight: number;
  testWeight: number;
  performanceWeight: number;
  regressionWeight: number;
  sensitiveModules: string[];
  criticalSecurityFinding: boolean;
  calculatedAt: string;
}

export interface AIProblemItem {
  title: string;
  severity: string;
  detail: string;
}

export interface AIAnalysisResponse {
  id: string;
  deploymentId: string;
  modelName: string;
  promptVersion: string;
  summary: string;
  problems: AIProblemItem[];
  possibleCauses: string[];
  recommendations: string[];
  confidence: number;
  processingTimeMs: number | null;
  createdAt: string;
}

export interface AnalystReviewResponse {
  id: string;
  deploymentId: string;
  analystId: string | null;
  analystEmail: string | null;
  analystRole: string | null;
  aiDecision: DeploymentDecision | null;
  analystDecision: DeploymentDecision;
  reason: string;
  override: boolean;
  createdAt: string;
}

export interface DeploymentKpis {
  totalDeployments: number;
  blockedDeployments: number;
  allowedDeployments: number;
  manualReviewDeployments: number;
  averageRiskScore: number;
  totalOverrides: number;
}

export interface CreateDeploymentPayload {
  projectId: string;
  sourceVersionId: string;
  targetVersionId: string;
  environment?: string;
}

export interface AnalyzeDeploymentPayload {
  failedTests?: number;
  totalTests?: number;
  criticalSecurityFindings?: number;
  highSecurityFindings?: number;
  mediumSecurityFindings?: number;
  performanceChangePercent?: number;
  changedFiles?: string[];
  changedModules?: string[];
}

export interface AuditLogItem {
  id: string;
  userId: string | null;
  userEmail: string | null;
  entityType: string;
  entityId: string | null;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  createdAt: string;
}

export interface RiskRuleItem {
  id: string;
  projectId: string | null;
  name: string;
  category: "SECURITY" | "PERFORMANCE" | "REGRESSION" | "TEST";
  weight: number;
  threshold: number | null;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | null;
  enabled: boolean;
  version: string;
  createdAt: string;
}

export interface ProjectRiskRulesResponse {
  rules: RiskRuleItem[];
  canEdit: boolean;
}

function headers(): HeadersInit {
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

async function handleJson<T>(res: Response): Promise<T> {
  if (res.status === 204) {
    return null as T;
  }
  if (!res.ok) {
    if (res.status === 401) {
      performAutoLogout("session_expired");
    }
    const body = await res.json().catch(() => ({}));
    const msg = (body as { message?: string }).message || `Request failed (${res.status})`;
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export async function listDeployments(projectId?: string): Promise<DeploymentSummary[]> {
  const qs = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  return handleJson(await fetch(`/api/v1/deployments${qs}`, { headers: headers() }));
}

export async function getDeploymentKpis(): Promise<DeploymentKpis> {
  return handleJson(await fetch("/api/v1/deployments/kpis", { headers: headers() }));
}

export async function getDeployment(id: string): Promise<DeploymentSummary> {
  return handleJson(await fetch(`/api/v1/deployments/${id}`, { headers: headers() }));
}

export async function createDeployment(payload: CreateDeploymentPayload): Promise<DeploymentSummary> {
  return handleJson(
    await fetch("/api/v1/deployments", {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(payload),
    })
  );
}

export async function analyzeDeployment(
  id: string,
  payload?: AnalyzeDeploymentPayload
): Promise<DeploymentSummary> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/analyze`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(payload ?? {}),
    })
  );
}

export async function retestDeployment(id: string): Promise<DeploymentSummary> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/retest`, {
      method: "POST",
      headers: headers(),
    })
  );
}

export async function getDeploymentDiff(id: string): Promise<VersionDiffResponse | null> {
  return handleJson(await fetch(`/api/v1/deployments/${id}/diff`, { headers: headers() }));
}

export async function getDeploymentRisk(id: string): Promise<DeploymentRiskResponse | null> {
  return handleJson(await fetch(`/api/v1/deployments/${id}/risk`, { headers: headers() }));
}

export async function recalculateDeploymentRisk(id: string): Promise<DeploymentRiskResponse> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/risk/recalculate`, {
      method: "POST",
      headers: headers(),
    })
  );
}

export async function getDeploymentAiAnalysis(id: string): Promise<AIAnalysisResponse | null> {
  return handleJson(await fetch(`/api/v1/deployments/${id}/ai-analysis`, { headers: headers() }));
}

export async function regenerateDeploymentAiAnalysis(id: string): Promise<AIAnalysisResponse> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/ai-analysis`, {
      method: "POST",
      headers: headers(),
    })
  );
}

export async function listRecentAiAnalyses(): Promise<AIAnalysisResponse[]> {
  return handleJson(await fetch("/api/v1/deployments/ai-analyses", { headers: headers() }));
}

export async function getDeploymentReviews(id: string): Promise<AnalystReviewResponse[]> {
  return handleJson(await fetch(`/api/v1/deployments/${id}/reviews`, { headers: headers() }));
}

export async function approveDeployment(id: string, reason: string): Promise<AnalystReviewResponse> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/approve`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ decision: "ALLOW", reason }),
    })
  );
}

export async function blockDeployment(id: string, reason: string): Promise<AnalystReviewResponse> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/block`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ decision: "BLOCK", reason }),
    })
  );
}

export async function overrideDeployment(
  id: string,
  decision: "OVERRIDE_ALLOW" | "OVERRIDE_BLOCK",
  reason: string
): Promise<AnalystReviewResponse> {
  return handleJson(
    await fetch(`/api/v1/deployments/${id}/override`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ decision, reason }),
    })
  );
}

export async function listAuditLogs(action?: string): Promise<AuditLogItem[]> {
  const qs = action ? `?action=${encodeURIComponent(action)}` : "";
  return handleJson(await fetch(`/api/v1/audit-logs${qs}`, { headers: headers() }));
}

export async function getDeploymentAudit(id: string): Promise<AuditLogItem[]> {
  return handleJson(await fetch(`/api/v1/deployments/${id}/audit`, { headers: headers() }));
}

export async function listRiskRules(): Promise<RiskRuleItem[]> {
  return handleJson(await fetch("/api/v1/risk-rules", { headers: headers() }));
}

export async function updateRiskRule(
  id: string,
  payload: Partial<Pick<RiskRuleItem, "name" | "weight" | "threshold" | "enabled">>
): Promise<RiskRuleItem> {
  return handleJson(
    await fetch(`/api/v1/risk-rules/${id}`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify(payload),
    })
  );
}

export async function listProjectRiskRules(projectId: string): Promise<ProjectRiskRulesResponse> {
  return handleJson(await fetch(`/api/v1/projects/${projectId}/risk-rules`, { headers: headers() }));
}

export async function createProjectRiskRule(
  projectId: string,
  payload: Pick<RiskRuleItem, "name" | "category" | "weight" | "threshold" | "severity" | "enabled">
): Promise<RiskRuleItem> {
  return handleJson(
    await fetch(`/api/v1/projects/${projectId}/risk-rules`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify(payload),
    })
  );
}

export async function updateProjectRiskRule(
  projectId: string,
  ruleId: string,
  payload: Partial<Pick<RiskRuleItem, "name" | "weight" | "threshold" | "enabled">>
): Promise<RiskRuleItem> {
  return handleJson(
    await fetch(`/api/v1/projects/${projectId}/risk-rules/${ruleId}`, {
      method: "PUT",
      headers: headers(),
      body: JSON.stringify(payload),
    })
  );
}

export async function deleteProjectRiskRule(projectId: string, ruleId: string): Promise<void> {
  const res = await fetch(`/api/v1/projects/${projectId}/risk-rules/${ruleId}`, {
    method: "DELETE",
    headers: headers(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { message?: string }).message || `Request failed (${res.status})`);
  }
}
