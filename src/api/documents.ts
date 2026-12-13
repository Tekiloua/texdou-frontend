import axios from "axios"
import api from "./client"

// ─── Documents ──────────────────────────────────────────────────────────────
export interface DocumentType {
  id: number
  nom: string | null
  chemin_fichier: string | null
  nouveau_chemin: string | null
  mime_type: string | null
  taille_octets: number | null
  date_upload: string | null
}

export interface TexteDocumentAssociation {
  texte_id: number
  document_id: number
}

export const fetchDocuments = () =>
  api.get<DocumentType[]>("/documents").then((r) => r.data)

export const fetchLatestDocuments = () =>
  api.get("/latest-documents").then((r) => r.data)

export const fetchTextesDocuments = () =>
  api.get<TexteDocumentAssociation[]>("/textes-documents").then((r) => r.data)

export const fetchDocumentsByTexteId = (texteId: string | number) =>
  api.get<DocumentType[]>(`/textes/${texteId}/documents`).then((r) => r.data)

// Télécharge le contenu binaire d'un document déjà stocké côté serveur et le
// reconstruit en objet File natif du navigateur — pour pouvoir le réutiliser
// tel quel dans LexicalDocEditor (miniatures) et dans updateTexte (le champ
// "files" y matche par nom + taille, donc on garde nom et taille identiques
// pour que ce document ne soit pas considéré comme "nouveau" au moment du
// save et donc dupliqué côté serveur).
// Identité SQL préservée sans altérer les objets File ni leur nom.
const linkedDocumentIds = new WeakMap<File, number>()
export const getLinkedDocumentId = (file: File): number | undefined => linkedDocumentIds.get(file)

async function documentToFile(texteId: string | number, doc: DocumentType): Promise<File> {
  const response = await api.get(`/textes/${texteId}/documents/${doc.id}/file`, {
    responseType: "blob",
  })
  const blob: Blob = response.data
  const file = new File([blob], doc.nom ?? "document", {
    type: doc.mime_type ?? blob.type,
  })
  linkedDocumentIds.set(file, doc.id)
  return file
}

// Version "prête à l'emploi" pour préremplir le state `files` du formulaire
// d'édition d'un texte : récupère la liste des documents liés, puis
// télécharge chacun en parallèle. Un échec isolé (fichier manquant sur le
// disque, etc.) n'empêche pas les autres documents d'être chargés — on log
// juste l'erreur et on continue avec ce qui a pu être récupéré.
//
// IMPORTANT : le résultat distingue explicitement "ce texte n'a réellement
// aucun document" de "le téléchargement a échoué" via `failedCount`. Ne
// jamais traiter un `files` vide comme équivalent à "aucun document" sans
// vérifier `failedCount === 0` — sinon un échec réseau silencieux (mauvais
// chemin, 401, fichier manquant) est interprété comme "l'utilisateur a
// retiré tous les documents" et le PUT /textes/{id} qui suit les supprime
// réellement côté backend.
export interface TexteDocumentsPrefillResult {
  files: File[]
  totalDocuments: number
  failedCount: number
  failedDocumentIds: number[]
}

export const fetchTexteDocumentsAsFiles = async (
  texteId: string | number
): Promise<TexteDocumentsPrefillResult> => {
  const documents = await fetchDocumentsByTexteId(texteId)
  const results = await Promise.allSettled(documents.map((doc) => documentToFile(texteId, doc)))

  let failedCount = 0
  const failedDocumentIds: number[] = []
  results.forEach((r, index) => {
    if (r.status === "rejected") {
      failedCount += 1
      failedDocumentIds.push(documents[index].id)
      console.error("Impossible de récupérer un document existant :", r.reason)
    }
  })

  const files = results
    .filter((r): r is PromiseFulfilledResult<File> => r.status === "fulfilled")
    .map((r) => r.value)

  return { files, totalDocuments: documents.length, failedCount, failedDocumentIds }
}

export interface MissingTexteDocument {
  id: number
  nom: string | null
  chemin_relatif: string | null
}

export const fetchMissingTexteDocuments = (texteId: string | number) =>
  api.get<MissingTexteDocument[]>(`/textes/${texteId}/documents/manquants`)
    .then((response) => response.data)

export const unlinkMissingTexteDocument = (texteId: string | number, documentId: number) =>
  api.delete(`/textes/${texteId}/documents/${documentId}/dissocier-manquant`)
    .then((response) => response.data)

// ─── Documents orphelins (non liés à un texte) ──────────────────────────────
export const fetchOrphanDocuments = () =>
  api.get<DocumentType[]>("/documents/orphelins").then((r) => r.data)

export const deleteOrphanDocument = (id: number) =>
  api.delete(`/documents/orphelins/${id}`).then((r) => r.data)

// ─── Qualité des documents ──────────────────────────────────────────────────
export type QualiteDocumentType = {
  id: number
  document_id: number
  page: number
  blur: number
  skew: number
  noise_score: number
  black_pixel_ratio: number
  entropy: number
  brightness: number
  score: number
}

export async function fetchQualitesDocument(
  documentId: number
): Promise<QualiteDocumentType[]> {
  try {
    const { data } = await api.get(`/qualites-documents/document/${documentId}`)
    return data.pages // le schéma QualiteDocumentListResponse a un champ "pages"
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return [] // aucune qualité enregistrée pour ce doc
    }
    throw new Error("Erreur lors du chargement des qualités")
  }
}
// Affichage des métriques dans le formulaire d'édition : permission page:add-texte.
// Le backend vérifie que le document appartient bien au texte concerné.
export const fetchTexteDocumentQualites = (texteId: string | number, documentId: number) =>
  api.get<QualiteDocumentType[]>(`/textes/${texteId}/documents/${documentId}/qualites`)
    .then((response) => response.data)
