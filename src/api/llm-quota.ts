import api from "./client"

export type MyQuota = { user_id: number; tokens_used: number; threshold_tokens: number; regressed: boolean; generation: number }
export type QuotaUser = { user_id: number; numero: string; username: string | null; tokens_used: number }
export const llmQuotaApi = {
  me: async () => (await api.get<MyQuota>("/llm-quota/me")).data,
  settings: async () => (await api.get<{ threshold_tokens: number }>("/llm-quota/settings")).data,
  updateThreshold: async (threshold_tokens: number) => (await api.put("/llm-quota/settings", { threshold_tokens })).data,
  users: async () => (await api.get<QuotaUser[]>("/llm-quota/users")).data,
  reset: async (target: { user_id: number } | { all_users: true }) => (await api.post("/llm-quota/reset", target)).data,
}
