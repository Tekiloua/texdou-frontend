import api, { SERVER_URL } from "./client"

// ─── Statut RAG des documents d'un texte ────────────────────────────────────
export interface RagStatusEntry {
  document_id: number
  inclus: boolean
}

export const fetchRagStatusByTexteId = (texteId: string | number) =>
  api
    .get<RagStatusEntry[]>(`/textes/${texteId}/documents/rag-status`)
    .then((r) => r.data)

// Version bulk : tous les documents en un seul appel. À utiliser pour une
// liste de textes (ex: TextesTable) plutôt que fetchRagStatusByTexteId
// appelé une fois par ligne (pattern N+1).
export const fetchAllRagStatus = () =>
  api.get<RagStatusEntry[]>("/documents/rag-status").then((r) => r.data)

export interface RagIncludeResult {
  file: string
  chunks_indexed: number
  markdown_path: string
  chunks_path?: string
}

export const includeDocumentInRag = (documentId: number) =>
  api
    .post<RagIncludeResult>(`/documents/${documentId}/rag-include`)
    .then((r) => r.data)

// ─── Inclusion RAG par nom de document (case à cocher "RAG" du tableau des
// textes) ────────────────────────────────────────────────────────────────
// Bascule le champ "inclus" (0/1) de TOUS les chunks Chroma dont
// metadata["source"] correspond à un des noms de fichiers fournis (les
// documents liés au texte). Voir POST /rag/toggle-inclusion (rag_route.py).
export interface RagInclusionToggleResult {
  inclus: 0 | 1
  chunks_updated: number
  details: Record<string, number>
}

export const toggleRagInclusion = (sources: string[], inclus: 0 | 1) =>
  api
    .post<RagInclusionToggleResult>("/rag/toggle-inclusion", { sources, inclus })
    .then((r) => r.data)

export const fetchRagInclusionStatus = (sources: string[]) =>
  api
    .get<Record<string, boolean>>("/rag/inclusion-status", {
      params: { sources: sources.join(",") },
    })
    .then((r) => r.data)

// ─── RAG (upload & indexation de documents) ─────────────────────────────────
// POST /rag/upload (rag_route.py) : accepte un ou plusieurs PDF/images en
// multipart/form-data, champ "files" répété. Chaque fichier est extrait
// (VLM), découpé en chunks, embedé et indexé dans Chroma côté serveur.
export interface RagIndexedResult {
  file: string
  chunks_indexed: number
  markdown_path: string
  chunks_path?: string
}

export interface RagErrorResult {
  file: string
  error: string
}

export interface RagUploadResponse {
  indexed: RagIndexedResult[]
  errors: RagErrorResult[]
}

export const uploadRagDocuments = (files: File[]) => {
  const formData = new FormData()
  files.forEach((file) => formData.append("files", file))

  return api
    .post<RagUploadResponse>("/rag/upload", formData)
    .then((r) => r.data)
}

// ─── Progression en direct de l'indexation RAG (SSE) ────────────────────────
// Consommé par le terminal de publication : dès que l'id du texte créé/mis
// à jour est connu, on ouvre ce flux pour recevoir en direct les étapes
// réelles du chunking sémantique + embedding + upsert Chroma (voir
// GET /rag/ingest-progress/{texte_id} et _emit_ingest_progress côté
// backend). Le backend bufferise les tout premiers events si la tâche de
// fond démarre avant l'ouverture du flux, donc rien n'est perdu même en
// cas de connexion légèrement tardive.
export interface IngestProgressEvent {
  type:
    | "chunking_start"
    | "chunking_done"
    | "embedding_progress"
    | "upsert_progress"
    | "done"
    | "error"
  chunks_total?: number
  chunks_indexed?: number
  batch?: number
  total_batches?: number
  chunks_embedded?: number
  chunks_upserted?: number
  message?: string
}

export function subscribeIngestProgress(
  texteId: number | string,
  onEvent: (event: IngestProgressEvent) => void
): () => void {
  const source = new EventSource(`${SERVER_URL}/rag/ingest-progress/${texteId}`, {
    withCredentials: true,
  })

  source.onmessage = (e) => {
    try {
      onEvent(JSON.parse(e.data) as IngestProgressEvent)
    } catch (err) {
      console.error("Event de progression RAG invalide :", e.data, err)
    }
  }

  // Le flux se ferme normalement de lui-même côté backend juste après un
  // event "done"/"error" (voir stream_ingest_progress) — un onerror ici
  // signale donc une coupure anormale (réseau, timeout proxy), pas la fin
  // normale du flux.
  source.onerror = () => {
    source.close()
  }

  return () => source.close()
}

// Événements transactionnels : émission EN DIRECT pendant la requête HTTP.
export type TextSaveProgressEvent = Omit<IngestProgressEvent, "type"> & {
  type: IngestProgressEvent["type"] | "sql_ready" | "cleanup_start" | "skipped" | "rollback_start" | "rollback_done" | "stream_error"
  sql_ok?: boolean
  chroma_ok?: boolean
}

export function subscribeTextSaveProgress(
  operationId: string,
  onEvent: (event: TextSaveProgressEvent) => void,
): () => void {
  const source = new EventSource(
    `${SERVER_URL}/rag/operation-progress/${encodeURIComponent(operationId)}`,
    { withCredentials: true },
  )
  let finished = false
  source.onmessage = (message) => {
    try {
      const event = JSON.parse(message.data) as TextSaveProgressEvent
      onEvent(event)
      if (event.type === "done" || event.type === "error") {
        finished = true
        source.close()
      }
    } catch (error) {
      console.error("Événement d'indexation invalide", error)
    }
  }
  source.onerror = () => {
    source.close()
    if (!finished) {
      onEvent({ type: "stream_error", message: "Connexion au suivi d'indexation interrompue." })
    }
  }
  return () => { finished = true; source.close() }
}

// ─── Chroma (explorateur de chunks) ─────────────────────────────────────────
export interface ChunkItem {
  id: number
  embedding_id: string
  created_at: string
  document: string | null
  chunk_index: number | null
  source: string | null
  markdown_path: string | null
  pages: string | null
  batch: string | null
  // Statut d'inclusion dans la recherche RAG (0 ou 1, voir chroma_route.py
  // et POST /rag/toggle-inclusion). Par défaut à 1 côté backend.
  inclus: number
}

export interface PaginatedChunks {
  items: ChunkItem[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface StatsResponse {
  total_chunks: number
  total_sources: number
  collections: Array<{
    id: string
    name: string
    dimension: number | null
    total_embeddings: number
  }>
}

export interface SourceItem {
  source: string
  chunk_count: number
}

export interface FetchChunksParams {
  page: number
  pageSize: number
  source?: string
  search?: string
}

export const chromaApi = {
  getStats: (): Promise<StatsResponse> =>
    api.get("/chroma/stats").then((r) => r.data),

  getChunks: ({
    page,
    pageSize,
    source,
    search,
  }: FetchChunksParams): Promise<PaginatedChunks> =>
    api
      .get("/chroma/chunks", {
        params: {
          page,
          page_size: pageSize,
          ...(source ? { source } : {}),
          ...(search ? { search } : {}),
        },
      })
      .then((r) => r.data),

  getChunkById: (id: number): Promise<ChunkItem> =>
    api.get(`/chroma/chunks/${id}`).then((r) => r.data),

  getSources: (): Promise<SourceItem[]> =>
    api.get("/chroma/sources").then((r) => r.data),
}

// Inclusion par identifiant de texte douanier : les PDF ne sont jamais ciblés.
export type TexteInclusionState = Record<string, { indexed: boolean; inclus: boolean }>
export const fetchTextesInclusion = (texteIds: (string | number)[]): Promise<TexteInclusionState> =>
  api.get("/rag/textes-inclusion-status", { params: { ids: texteIds.join(",") } }).then((r) => r.data)
export const toggleTexteInclusion = (texteId: number, inclus: 0 | 1) =>
  api.post("/rag/toggle-texte-inclusion", { texte_id: texteId, inclus }).then((r) => r.data)
