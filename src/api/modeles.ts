import api from "@/api/client"

export type ModelUsage =
  | "chat"
  | "embedding"
  | "chunking"
  | "vision"
  | "regression"
  | "vision_regression"
export type Modele = {
  usage: ModelUsage
  provider: "openrouter" | "ollama"
  model_id: string
  api_url: string
  updated_at: string
}
export type ModeleChange = {
  provider: "openrouter" | "ollama"
  model_id: string
  api_url: string
}
export type ReindexJob = {
  id: number
  status: "running" | "completed" | "failed"
  total: number
  processed: number
  target_model: string
  source_collection: string
  target_collection: string
  error: string | null
}
export type ReindexStatus = {
  active_collection: string
  indexed_embedding_model: string
  configured_embedding_model: string
  indexed_embedding_url: string
  configured_embedding_url: string
  indexed_embedding_provider: "openrouter" | "ollama"
  configured_embedding_provider: "openrouter" | "ollama"
  needs_reindex: boolean
  total_chunks: number
  latest_job: ReindexJob | null
}
export const modelesApi = {
  activeStatuses: async () =>
    (
      await api.get<{ kind: "chat" | "vision"; regressed: boolean }[]>(
        "/modeles/active-status"
      )
    ).data,

  openrouterStatus: async () =>
    (
      await api.get<{ configured: boolean; database_stored: boolean }>(
        "/modeles/openrouter-key"
      )
    ).data,
  saveOpenrouterKey: async (api_key: string) =>
    (await api.put("/modeles/openrouter-key", { api_key })).data,

  test: async (usage: ModelUsage, config: ModeleChange) =>
    (
      await api.post<{
        ok: boolean
        dimensions: number | null
        elapsed_ms: number
      }>("/modeles/test", { usage, ...config }, { timeout: 120000 })
    ).data,
  list: async () => (await api.get<Modele[]>("/modeles")).data,
  saveAll: async (
    changes: Partial<Record<ModelUsage, ModeleChange>>,
    confirm_embedding = false
  ) =>
    (await api.put<Modele[]>("/modeles", { changes, confirm_embedding })).data,
  reindexStatus: async () =>
    (await api.get<ReindexStatus>("/rag/reindex/status")).data,
  startReindex: async () => (await api.post<ReindexJob>("/rag/reindex")).data,
}
