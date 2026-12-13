import { z } from "zod"

// ---------- Types ----------
// Hiérarchie : Titre > Chapitre > Article (> contenu de l'article)
// Les champs optionnels (chapitre_id, titre_id, indexed, indexed_at) sont
// renvoyés par GET /code-douanes (voir api/code-douanes.ts).

export interface Article {
  id: number
  chapitre_id?: number
  section_id?: number | null
  numero: string
  /** Intitulé facultatif : null/absent si l'article n'a pas de titre */
  titre?: string | null
  contenu: string
  /** false = le vecteur Chroma est absent ou ne correspond plus au contenu */
  indexed?: boolean
  indexed_at?: string | null
}

export interface SectionDouane {
  id: number
  chapitre_id: number
  numero: string
  titre: string
  description: string
  articles: Article[]
}

export interface Chapitre {
  id: number
  titre_id?: number
  numero: string
  titre: string
  description: string
  articles: Article[] // articles sans section
  sections: SectionDouane[]
}

export interface Titre {
  id: number
  numero: string
  titre: string
  description: string
  chapitres: Chapitre[]
}

export type DeleteTarget =
  | { type: "titre"; titreId: number }
  | { type: "chapitre"; chapitreId: number }
  | { type: "section"; sectionId: number }
  | { type: "article"; chapitreId: number; articleId: number }

// ---------- Schémas de validation ----------

export const titreSchema = z.object({
  numero: z.string().trim().min(1, "Le numéro est obligatoire"),
  titre: z.string().trim().min(3, "L'intitulé doit contenir au moins 3 caractères"),
  description: z.string(),
})
export type TitreFormValues = z.infer<typeof titreSchema>

export const chapitreSchema = z.object({
  titre_id: z.number({ message: "Choisissez un titre" }),
  numero: z.string().trim().min(1, "Le numéro est obligatoire"),
  titre: z.string().trim().min(3, "L'intitulé doit contenir au moins 3 caractères"),
  description: z.string(),
})
export type ChapitreFormValues = z.infer<typeof chapitreSchema>

export const sectionSchema = z.object({
  chapitre_id: z.number({ message: "Choisissez un chapitre" }),
  numero: z.string().trim().min(1, "Le numéro est obligatoire"),
  titre: z.string().trim().min(3, "L'intitulé doit contenir au moins 3 caractères"),
  description: z.string(),
})
export type SectionFormValues = z.infer<typeof sectionSchema>

export const articleSchema = z.object({
  chapitre_id: z.number({ message: "Choisissez un chapitre" }),
  section_id: z.number().nullable().optional(),
  numero: z.string().trim().min(1, "Le numéro est obligatoire"),
  // Facultatif : vide accepté, sinon au moins 3 caractères
  titre: z
    .string()
    .trim()
    .refine((v) => v === "" || v.length >= 3, {
      message: "L'intitulé doit contenir au moins 3 caractères",
    }),
  contenu: z.string().trim().min(10, "Le contenu doit contenir au moins 10 caractères"),
})
export type ArticleFormValues = z.infer<typeof articleSchema>