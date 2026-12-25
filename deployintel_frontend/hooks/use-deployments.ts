import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listDeployments,
  getDeploymentKpis,
  getDeployment,
  createDeployment,
  analyzeDeployment,
  retestDeployment,
  getDeploymentDiff,
  getDeploymentRisk,
  recalculateDeploymentRisk,
  getDeploymentAiAnalysis,
  regenerateDeploymentAiAnalysis,
  listRecentAiAnalyses,
  getDeploymentReviews,
  getDeploymentAudit,
  listAuditLogs,
  listRiskRules,
  updateRiskRule,
  listProjectRiskRules,
  createProjectRiskRule,
  updateProjectRiskRule,
  deleteProjectRiskRule,
  approveDeployment,
  blockDeployment,
  overrideDeployment,
  type CreateDeploymentPayload,
  type AnalyzeDeploymentPayload,
  type RiskRuleItem,
} from "@/lib/api/deployments";

export function useDeployments(projectId?: string) {
  return useQuery({
    queryKey: ["deployments", projectId ?? "all"],
    queryFn: () => listDeployments(projectId),
  });
}

export function useDeploymentKpis() {
  return useQuery({
    queryKey: ["deployment-kpis"],
    queryFn: getDeploymentKpis,
  });
}

export function useDeploymentDetail(id: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["deployment", id] });
    qc.invalidateQueries({ queryKey: ["deployments"] });
    qc.invalidateQueries({ queryKey: ["deployment-kpis"] });
    qc.invalidateQueries({ queryKey: ["audit-logs"] });
  };

  const deployment = useQuery({ queryKey: ["deployment", id], queryFn: () => getDeployment(id), enabled: !!id });
  const diff = useQuery({ queryKey: ["deployment", id, "diff"], queryFn: () => getDeploymentDiff(id), enabled: !!id });
  const risk = useQuery({ queryKey: ["deployment", id, "risk"], queryFn: () => getDeploymentRisk(id), enabled: !!id });
  const ai = useQuery({ queryKey: ["deployment", id, "ai"], queryFn: () => getDeploymentAiAnalysis(id), enabled: !!id });
  const reviews = useQuery({ queryKey: ["deployment", id, "reviews"], queryFn: () => getDeploymentReviews(id), enabled: !!id });
  const audit = useQuery({ queryKey: ["deployment", id, "audit"], queryFn: () => getDeploymentAudit(id), enabled: !!id });

  const analyze = useMutation({
    mutationFn: (payload?: AnalyzeDeploymentPayload) => analyzeDeployment(id, payload),
    onSuccess: invalidate,
  });
  const retest = useMutation({
    mutationFn: () => retestDeployment(id),
    onSuccess: invalidate,
  });
  const recalcRisk = useMutation({
    mutationFn: () => recalculateDeploymentRisk(id),
    onSuccess: invalidate,
  });
  const regenAi = useMutation({
    mutationFn: () => regenerateDeploymentAiAnalysis(id),
    onSuccess: invalidate,
  });
  const approve = useMutation({
    mutationFn: (reason: string) => approveDeployment(id, reason),
    onSuccess: invalidate,
  });
  const block = useMutation({
    mutationFn: (reason: string) => blockDeployment(id, reason),
    onSuccess: invalidate,
  });
  const override = useMutation({
    mutationFn: (args: { decision: "OVERRIDE_ALLOW" | "OVERRIDE_BLOCK"; reason: string }) =>
      overrideDeployment(id, args.decision, args.reason),
    onSuccess: invalidate,
  });

  return { deployment, diff, risk, ai, reviews, audit, analyze, retest, recalcRisk, regenAi, approve, block, override };
}

export function useCreateDeployment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDeploymentPayload) => createDeployment(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deployments"] });
      qc.invalidateQueries({ queryKey: ["deployment-kpis"] });
    },
  });
}

export function useRecentAiAnalyses() {
  return useQuery({
    queryKey: ["recent-ai-analyses"],
    queryFn: listRecentAiAnalyses,
  });
}

export function useAuditLogs(action?: string) {
  return useQuery({
    queryKey: ["audit-logs", action ?? "all"],
    queryFn: () => listAuditLogs(action),
  });
}

export function useRiskRules() {
  const qc = useQueryClient();
  const query = useQuery({ queryKey: ["risk-rules"], queryFn: listRiskRules });
  const update = useMutation({
    mutationFn: (args: { id: string; payload: Partial<Pick<RiskRuleItem, "name" | "weight" | "threshold" | "enabled">> }) =>
      updateRiskRule(args.id, args.payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["risk-rules"] }),
  });
  return { ...query, update };
}

export function useProjectRiskRules(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ["project-risk-rules", projectId] });

  const query = useQuery({
    queryKey: ["project-risk-rules", projectId],
    queryFn: () => listProjectRiskRules(projectId),
    enabled: !!projectId,
  });

  const create = useMutation({
    mutationFn: (payload: Pick<RiskRuleItem, "name" | "category" | "weight" | "threshold" | "severity" | "enabled">) =>
      createProjectRiskRule(projectId, payload),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: (args: { ruleId: string; payload: Partial<Pick<RiskRuleItem, "name" | "weight" | "threshold" | "enabled">> }) =>
      updateProjectRiskRule(projectId, args.ruleId, args.payload),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (ruleId: string) => deleteProjectRiskRule(projectId, ruleId),
    onSuccess: invalidate,
  });

  return {
    rules: query.data?.rules ?? [],
    canEdit: query.data?.canEdit ?? false,
    isLoading: query.isLoading,
    create,
    update,
    remove,
  };
}
