import { z } from "zod"

// ---------- Types ----------
// Hiérarchie : Titre > Chapitre > Article (> contenu de l'article)

export interface Article {
  id: number
  numero: string
  titre: string
  contenu: string
}

export interface Chapitre {
  id: number
  numero: string
  titre: string
  description: string
  articles: Article[]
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

export const articleSchema = z.object({
  chapitre_id: z.number({ message: "Choisissez un chapitre" }),
  numero: z.string().trim().min(1, "Le numéro est obligatoire"),
  titre: z.string().trim().min(3, "L'intitulé doit contenir au moins 3 caractères"),
  contenu: z.string().trim().min(10, "Le contenu doit contenir au moins 10 caractères"),
})
export type ArticleFormValues = z.infer<typeof articleSchema>

// ---------- Données de prototype ----------

export const INITIAL_TITRES: Titre[] = [
  {
    id: 1,
    numero: "PREMIER",
    titre: "Principes généraux du régime des douanes",
    description: "",
    chapitres: [
      {
        id: 1,
        numero: "PREMIER",
        titre: "Définition de la législation et de la réglementation douanière",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 2,
        numero: "II",
        titre: "Généralités",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 3,
        numero: "III",
        titre: "Loi tarifaire",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 4,
        numero: "IV",
        titre: "Pouvoirs généraux du gouvernement",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 5,
        numero: "IV BIS",
        titre: "Droits et obligations des personnes au regard de la législation douanière",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 6,
        numero: "V",
        titre: "Conditions d'application de la loi tarifaire",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 7,
        numero: "VI",
        titre: "Prohibitions",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      },
      {
        id: 8,
        numero: "VII",
        titre: "Contrôle du commerce extérieur et des changes",
        description: "",
        articles: [
          {
            id: 1,
            numero: "1",
            titre: "Territoire douanier",
            contenu:
              "Le territoire douanier comprend l'ensemble du territoire national, y compris les eaux territoriales et l'espace aérien.",
          },
          {
            id: 2,
            numero: "2",
            titre: "Définitions",
            contenu:
              "Au sens du présent code, on entend par marchandises tous les biens meubles susceptibles de faire l'objet d'un commerce.",
          },
        ],
      }

    ],
  },
  {
    id: 2,
    numero: "II",
    titre: "Organisation et fonctionnement du service des douanes",
    description: "Missions, pouvoirs et obligations de l'administration douanière.",
    chapitres: [
      {
        id: 2,
        numero: "I",
        titre: "Missions de l'administration",
        description: "",
        articles: [
          {
            id: 3,
            numero: "3",
            titre: "Missions de l'administration",
            contenu:
              "L'administration des douanes est chargée de percevoir les droits et taxes et de veiller au respect de la réglementation.",
          },
        ],
      },
      {
        id: 3,
        numero: "II",
        titre: "Pouvoirs de contrôle",
        description: "",
        articles: [
          {
            id: 4,
            numero: "4",
            titre: "Visite des marchandises",
            contenu:
              "Les agents des douanes peuvent procéder à la visite des marchandises, des moyens de transport et des personnes.",
          },
        ],
      },
    ],
  },
]