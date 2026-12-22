import api from "./client"

export type MyQuota = {
  user_id: number
  tokens_used: number
  threshold_tokens: number
  regressed: boolean
  generation: number
}
export type QuotaUser = {
  user_id: number
  numero: string
  username: string | null
  tokens_used: number
}
export const llmQuotaApi = {
  me: async () => (await api.get<MyQuota>("/llm-quota/me")).data,
  settings: async () =>
    (await api.get<{ threshold_tokens: number }>("/llm-quota/settings")).data,
  updateThreshold: async (threshold_tokens: number) =>
    (await api.put("/llm-quota/settings", { threshold_tokens })).data,
  users: async () => (await api.get<QuotaUser[]>("/llm-quota/users")).data,
  reset: async (target: { user_id: number } | { all_users: true }) =>
    (await api.post("/llm-quota/reset", target)).data,
}

export type AiScope = "global" | "expert_v2"
export type AiKind = "chat" | "vision"
export type AiCycle = {
  scope: AiScope
  kind: "combined"
  threshold_tokens: number
  tokens_used: number
  generation: number
  regressed: boolean
  reset_period: "manual" | "daily" | "weekly" | "monthly"
  period_started_at: string
}
export type AiUserCycle = {
  user_id: number
  numero: string
  username: string | null
  role: string
  chat: number
  vision: number
  total: number
}
export const aiQuotaApi = {
  cycles: async () => (await api.get<AiCycle[]>("/llm-quota/cycles")).data,
  users: async () =>
    (await api.get<AiUserCycle[]>("/llm-quota/cycles/users")).data,
  save: async (
    entry: Pick<AiCycle, "scope" | "threshold_tokens" | "reset_period">
  ) => (await api.put("/llm-quota/cycles/settings", entry)).data,
  reset: async (target: { scope: AiScope; user_id?: number }) =>
    (await api.post("/llm-quota/cycles/reset", target)).data,
}
