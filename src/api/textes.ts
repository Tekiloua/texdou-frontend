import type { TexteType } from "@/types"
import api from "./client"
import { getLinkedDocumentId } from "./documents"

// ─── Lecture ────────────────────────────────────────────────────────────────
export const fetchTextes = () => api.get("/textes").then((r) => r.data)

export const fetchTexteById = (id: string) =>
  api.get(`/textes/${id}`).then((r) => r.data)

export const fetchTextesPublics = () =>
  api.get("/textes-publics").then((r) => r.data)

export const fetchTextePubliqueById = (id: string) =>
  api.get(`/textes-publics/${id}`).then((r) => r.data)

// ─── Liste paginée ("voir plus") ────────────────────────────────────────────
export interface PaginatedTextesResponse {
  items: TexteType[]
  total: number
  has_more: boolean
}

export const fetchTextesPaginated = (limit: number, offset: number) =>
  api
    .get<PaginatedTextesResponse>("/textes/paginated", {
      params: { limit, offset },
    })
    .then((r) => r.data)

// ─── Textes Références ──────────────────────────────────────────────────────
export interface TexteReferenceType {
  id: number
  texte_id: number
  titre: string | null
  numero: string | null
  date_mise_en_vigueur: string | null
  categorie: string | null
  statut: string | null
  lien_url: string | null
  texte_lie_id: number | null
}

export const fetchReferencesByTexteId = (texteId: string | number) =>
  api
    .get<TexteReferenceType[]>(`/textes/${texteId}/references`)
    .then((r) => r.data)

export const fetchTextesReferences = () =>
  api.get("/textes-references").then((r) => r.data)

export interface TexteReferenceCreatePayload {
  texte_id: number
  titre?: string | null
  numero?: string | null
  date_mise_en_vigueur?: string | null
  categorie?: string | null
  statut?: string | null
  lien_url?: string | null
  texte_lie_id?: number | null
}

export const addTexteReference = (payload: TexteReferenceCreatePayload) =>
  api
    .post<TexteReferenceType>("/textes-references", payload)
    .then((r) => r.data)

// ─── Textes Liens utiles (table liens_utiles) ───────────────────────────────
// Forme renvoyée par le backend pour un lien utile déjà enregistré (donc
// avec un id serveur et son texte_id, contrairement à LienUtileInputPayload
// qui est ce qu'on ENVOIE lors de la création/édition d'un texte).
export interface LienUtileType {
  id: number
  texte_id: number
  titre: string | null
  url: string | null
  entite: string | null
}

export const fetchLiensUtiles = () =>
  api.get("/liens-utiles").then((r) => r.data)

export const fetchLiensUtilesByTexteId = (texteId: string | number) =>
  api
    .get<LienUtileType[]>(`/textes/${texteId}/liens-utiles`)
    .then((r) => r.data)

// ─── Textes : création ──────────────────────────────────────────────────────
export interface TexteCreatePayload {
  titre: string
  numero?: string | null
  date_mise_en_vigueur?: string | null
  signataires: { nom: string; titre: string }[]
  resume?: string | null
  mots_cles?: string | null
  contenu_html?: string | null
  categorie_id: number
  statut_id: number
  publish?: number
  rag?: number
  theme_ids?: number[]
}

// Référence liée envoyée EN MÊME TEMPS que la création du texte : mêmes
// champs qu'une référence, mais sans texte_id (le texte n'existe pas
// encore côté serveur au moment de la requête — voir TexteReferenceInput
// dans texte_reference_schemas.py).
export interface TexteReferenceInputPayload {
  titre?: string | null
  numero?: string | null
  date_mise_en_vigueur?: string | null
  categorie?: string | null
  statut?: string | null
  lien_url?: string | null
  texte_lie_id?: number | null
}

// Lien utile envoyé EN MÊME TEMPS que la création/édition du texte : mêmes
// champs qu'un lien utile, mais sans texte_id (déduit côté serveur — voir
// LienUtileInput dans lien_utile_schemas.py).
export interface LienUtileInputPayload {
  titre?: string | null
  url?: string | null
  entite?: string | null
}

// Qualités par position dans le tableau files : [] = document non analysé.
export type DocumentQualityPayload = Array<Array<Record<string, number>>>

// /add-texte accepte désormais un multipart/form-data (et non plus du JSON
// pur) afin de transporter les fichiers importés (images/PDF), les
// références liées et les liens utiles en une seule requête, dans la même
// transaction que la création du texte côté backend.
//   - "texte"        : le payload du texte, sérialisé en JSON
//   - "references"   : la liste des références liées, sérialisée en JSON
//   - "liens_utiles" : la liste des liens utiles, sérialisée en JSON
//   - "files"        : un champ répété, un par fichier
// On ne fixe pas manuellement le header Content-Type : axios détecte le
// FormData et pose lui-même le bon "multipart/form-data; boundary=...".
export const addTexte = (
  payload: TexteCreatePayload,
  files: File[] = [],
  references: TexteReferenceInputPayload[] = [],
  liensUtiles: LienUtileInputPayload[] = [],
  qualites: DocumentQualityPayload = [],
  operationId?: string
) => {
  const formData = new FormData()
  formData.append("texte", JSON.stringify(payload))
  formData.append("references", JSON.stringify(references))
  formData.append("liens_utiles", JSON.stringify(liensUtiles))
  formData.append("qualites", JSON.stringify(qualites))
  if (operationId) formData.append("operation_id", operationId)
  files.forEach((file) => formData.append("files", file))

  return api.post("/add-texte", formData).then((r) => r.data)
}

// ─── Textes : édition / suppression ─────────────────────────────────────────
export type TexteUpdatePayload = Partial<TexteCreatePayload>

export interface TexteUpdateOptions {
  files?: File[]
  qualites?: DocumentQualityPayload
  references?: TexteReferenceInputPayload[]
  liensUtiles?: LienUtileInputPayload[]
  // Réservé aux toggles dédiés (updateTexteRag / updateTextePublish) : ne
  // JAMAIS le passer à true depuis le formulaire d'édition générique, sous
  // peine d'écraser rag/publish avec la valeur par défaut du formulaire.
  reindexLexical?: boolean
  statusFieldsProvided?: boolean
  operationId?: string
}

// PUT /textes/{id} accepte du multipart/form-data, comme /add-texte, pour
// transporter en même temps :
//   - "texte"        : les champs modifiés, sérialisés en JSON (mise à jour
//                      partielle : seuls les champs fournis sont pris en
//                      compte côté backend)
//   - "references"   : liste SOUHAITÉE des références liées, sérialisée en
//                      JSON. Omis = inchangé côté backend (utile pour
//                      updateTextePublish/Rag qui ne veulent toucher qu'un
//                      seul champ).
//   - "liens_utiles" : liste SOUHAITÉE des liens utiles, sérialisée en JSON.
//                      Omis = inchangé côté backend (même logique que
//                      "references"). Contrairement aux références, la
//                      liste envoyée REMPLACE entièrement l'existant côté
//                      backend (pas de diff fin par id).
//   - "files"        : état COMPLET voulu pour les documents du texte
//                      (existants conservés + nouveaux), pris en compte
//                      UNIQUEMENT si `options.files` est fourni (même
//                      convention que "references"/"liens_utiles" : absent
//                      = documents liés inchangés côté backend). Le backend
//                      compare alors chaque fichier envoyé (nom + taille)
//                      aux documents déjà liés : même nom/taille = inchangé,
//                      sinon nouveau fichier. Tout document déjà lié absent
//                      de cette liste est retiré — y compris si `options.files`
//                      est un tableau vide (`[]`), ce qui signifie alors
//                      explicitement "retirer tous les documents".
//                      N'appeler avec `options.files` que depuis le
//                      formulaire d'édition qui gère réellement les
//                      documents : les updates ponctuelles (publish/rag)
//                      ne doivent JAMAIS le fournir, pour ne pas supprimer
//                      les documents liés par accident.
export const updateTexte = (
  id: string | number,
  payload: TexteUpdatePayload,
  options?: TexteUpdateOptions
) => {
  const formData = new FormData()
  formData.append("texte", JSON.stringify(payload))
  if (options?.operationId) formData.append("operation_id", options.operationId)
  if (options?.reindexLexical) formData.append("reindex_lexical", "true")

  if (options?.references !== undefined) {
    formData.append("references", JSON.stringify(options.references))
  }
  if (options?.liensUtiles !== undefined) {
    formData.append("liens_utiles", JSON.stringify(options.liensUtiles))
  }
  // `files_provided` distingue explicitement "je fournis l'état complet
  // voulu des documents (même vide)" de "je ne fournis rien, ne touche pas
  // aux documents" : un champ multipart "files" absent et un tableau vide
  // sont indiscernables côté backend, d'où ce flag séparé.
  if (options?.files !== undefined) {
    formData.append("files_provided", "true")
    // IDs SQL exacts : évite de confondre deux documents de même nom/taille.
    // null signale un nouveau fichier ajouté depuis la zone d'upload.
    formData.append(
      "existing_document_ids",
      JSON.stringify(
        options.files.map((file) => getLinkedDocumentId(file) ?? null)
      )
    )
    options.files.forEach((file) => formData.append("files", file))
  }
  // Par défaut, rag/publish sont IGNORÉS par le backend même s'ils sont
  // présents dans `payload` (voir texte_route.py) : seuls les toggles
  // dédiés ci-dessous doivent passer `statusFieldsProvided: true`.
  if (options?.qualites !== undefined)
    formData.append("qualites", JSON.stringify(options.qualites))
  if (options?.statusFieldsProvided) {
    formData.append("status_fields_provided", "true")
  }

  return api.put(`/textes/${id}`, formData).then((r) => r.data)
}

export const updateTextePublish = (id: string | number, publish: 0 | 1) =>
  updateTexte(id, { publish }, { statusFieldsProvided: true })

export const updateTexteRag = (id: string | number, rag: 0 | 1) =>
  updateTexte(id, { rag }, { statusFieldsProvided: true })

export const deleteTextes = (
  ids: (string | number)[],
  deleteVectorCopy = false
) =>
  api
    .delete("/textes", {
      data: { ids: ids.map(Number), delete_vector_copy: deleteVectorCopy },
    })
    .then((r) => r.data)
