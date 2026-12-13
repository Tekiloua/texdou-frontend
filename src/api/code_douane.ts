import api from "./client"

// ─── Code des douanes : Titre > Chapitre > Article ─────────────────────────
// Les formes renvoyées sont compatibles (structurellement) avec les types
// Titre / Chapitre / Article de code-douane-types.ts : les champs d'état
// d'indexation sont simplement optionnels là-bas.

export const CODE_DOUANES_QUERY_KEY = ["code-douanes"] as const

// Extrait un message lisible d'une erreur axios (FastAPI renvoie `detail` soit
// en chaîne, soit en liste d'erreurs de validation pydantic).
export function getApiErrorMessage(error: unknown): string {
  const detail = (error as { response?: { data?: { detail?: unknown } } })
    ?.response?.data?.detail
  if (typeof detail === "string") return detail
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (typeof d?.msg === "string" ? d.msg : "valeur invalide"))
      .join(" ; ")
  }
  if (error instanceof Error) return error.message
  return "Une erreur est survenue."
}

export interface CodeArticle {
  id: number
  chapitre_id: number
  section_id: number | null
  numero: string
  /** Intitulé facultatif (null si l'article n'a pas de titre) */
  titre: string | null
  contenu: string
  /** true si le vecteur Chroma correspond au contenu actuel de l'article */
  indexed: boolean
  indexed_at: string | null
}

export interface CodeSection {
  id: number
  chapitre_id: number
  numero: string
  titre: string
  description: string
  articles: CodeArticle[]
}

export interface CodeChapitre {
  id: number
  titre_id: number
  numero: string
  titre: string
  description: string
  articles: CodeArticle[]
  sections: CodeSection[]
}

export interface CodeTitre {
  id: number
  numero: string
  titre: string
  description: string
  chapitres: CodeChapitre[]
}

export interface TitrePayload {
  numero: string
  titre: string
  description: string
}

export interface ChapitrePayload {
  titre_id: number
  numero: string
  titre: string
  description: string
}

export interface SectionPayload {
  chapitre_id: number
  numero: string
  titre: string
  description: string
}

export interface ArticlePayload {
  chapitre_id: number
  section_id?: number | null
  numero: string
  /** Facultatif : "" ou absent => le backend enregistre NULL */
  titre?: string | null
  contenu: string
}

export interface ArticleIndexResult {
  article_id: number
  chunk_id: string
  indexed: boolean
  characters: number
  tokens_estimate: number
}

// ─── Lecture ────────────────────────────────────────────────────────────────
export const fetchCodeDouanes = () =>
  api.get<CodeTitre[]>("/code-douanes").then((r) => r.data)

// ─── Titres ─────────────────────────────────────────────────────────────────
export const addTitreDouane = (data: TitrePayload) =>
  api.post<CodeTitre>("/code-douanes/titres", data).then((r) => r.data)

export const updateTitreDouane = (id: number, data: TitrePayload) =>
  api.put<CodeTitre>(`/code-douanes/titres/${id}`, data).then((r) => r.data)

export const deleteTitreDouane = (id: number) =>
  api.delete(`/code-douanes/titres/${id}`).then((r) => r.data)

// ─── Chapitres ──────────────────────────────────────────────────────────────
export const addChapitreDouane = (data: ChapitrePayload) =>
  api.post<CodeChapitre>("/code-douanes/chapitres", data).then((r) => r.data)

export const updateChapitreDouane = (id: number, data: ChapitrePayload) =>
  api
    .put<CodeChapitre>(`/code-douanes/chapitres/${id}`, data)
    .then((r) => r.data)

export const deleteChapitreDouane = (id: number) =>
  api.delete(`/code-douanes/chapitres/${id}`).then((r) => r.data)

// ─── Sections ───────────────────────────────────────────────────────────────
export const addSectionDouane = (data: SectionPayload) =>
  api.post<CodeSection>("/code-douanes/sections", data).then((r) => r.data)
export const updateSectionDouane = (id: number, data: SectionPayload) =>
  api.put<CodeSection>(`/code-douanes/sections/${id}`, data).then((r) => r.data)
export const deleteSectionDouane = (id: number) =>
  api.delete(`/code-douanes/sections/${id}`).then((r) => r.data)

// ─── Articles ───────────────────────────────────────────────────────────────
export const addArticleDouane = (data: ArticlePayload) =>
  api.post<CodeArticle>("/code-douanes/articles", data).then((r) => r.data)

export const updateArticleDouane = (id: number, data: ArticlePayload) =>
  api.put<CodeArticle>(`/code-douanes/articles/${id}`, data).then((r) => r.data)

export const deleteArticleDouane = (id: number) =>
  api.delete(`/code-douanes/articles/${id}`).then((r) => r.data)

// ─── Indexation Chroma ──────────────────────────────────────────────────────
// Ré-indexation forcée d'un article (synchrone : la promesse ne se résout
// qu'une fois le vecteur écrit ; une erreur d'embedding/Chroma est rejetée).
export const indexArticleRequest = (articleId: number) =>
  api
    .post<ArticleIndexResult>(`/code-douanes/articles/${articleId}/index`)
    .then((r) => r.data)

// Indexe en tâche de fond tous les articles absents ou périmés.
export const reindexCodeDouanesRequest = () =>
  api
    .post<{ scheduled: number }>("/code-douanes/reindex")
    .then((r) => r.data)

export interface CodeIndexStatus {
  collection: string
  exists: boolean
  chunks: number
  articles: number
}

export const fetchCodeIndexStatus = () =>
  api.get<CodeIndexStatus>("/code-douanes/index/status").then((r) => r.data)
