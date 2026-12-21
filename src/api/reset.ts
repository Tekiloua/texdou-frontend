import api, { SERVER_URL } from "@/api/client"

export type ResetOperation = "textes" | "collections" | "utilisateurs" | "historiques" | "consommations" | "conversations"
export type ResetEvent = { type: "progress" | "done" | "error"; step: string; detail: string; counts?: Record<string, unknown> }
export type ResetPayload = {
  operation: ResetOperation
  password: string
  confirmed: true
  collections?: string[]
  delete_files?: boolean
  history_categories?: string[]
}
export type CollectionOverview = { name: string; count: number }

export async function getResetCollections(): Promise<CollectionOverview[]> {
  const { data } = await api.get<CollectionOverview[]>("/reset/collections")
  return data
}

/** Le flux POST garde le mot de passe hors de l'URL. Les erreurs HTTP sont distinguées des étapes SSE. */
export async function executeReset(payload: ResetPayload, onEvent: (event: ResetEvent) => void): Promise<void> {
  const response = await fetch(`${SERVER_URL?.replace(/\/$/, "") ?? ""}/reset/execute`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw new Error(typeof data?.detail === "string" ? data.detail : `Erreur HTTP ${response.status}`)
  }
  if (!response.body) throw new Error("Flux de progression indisponible.")
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let final: "done" | "error" | null = null
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split(/\r?\n\r?\n/)
      buffer = events.pop() ?? ""
      for (const block of events) {
        const line = block.split(/\r?\n/).find((part) => part.startsWith("data: "))
        if (!line) continue
        const event = JSON.parse(line.slice(6)) as ResetEvent
        onEvent(event)
        if (event.type === "done" || event.type === "error") final = event.type
      }
    }
  } finally {
    reader.releaseLock()
  }
  if (final === "error") throw new Error("Opération partiellement exécutée : consultez les étapes affichées.")
  if (final !== "done") throw new Error("Connexion interrompue sans confirmation de fin ; vérifiez les données avant de réessayer.")
}
