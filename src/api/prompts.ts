import api from "@/api/client"

export type PromptName = "rag" | "no_context" | "ocr" | "chunking" | "summary" | "keywords" | "metadata"
export type PromptVersion = {
  version: number
  is_active: boolean
  created_at: string | null
  created_by: string | null
  content: string
}
export type PromptEntry = { key: PromptName; label: string; required: string[]; history: PromptVersion[] }

export const promptsApi = {
  list: async (): Promise<PromptEntry[]> => (await api.get<PromptEntry[]>("/prompts")).data,
  save: async (key: PromptName, content: string): Promise<{version: number}> =>
    (await api.put(`/prompts/${key}`, { content })).data,
  restore: async (key: PromptName, version: number): Promise<{version: number}> =>
    (await api.post(`/prompts/${key}/rollback/${version}`)).data,
}
