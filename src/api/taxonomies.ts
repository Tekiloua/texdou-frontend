import { slugify } from "@/hooks/slugify"
import api from "./client"

// ─── Catégories / Statuts / Thèmes ──────────────────────────────────────────

interface TaxonomyInput {
  nom: string
  slug?: string
  parent_id?: string | number | null
  description?: string | null
  couleur?: string
}

const buildTaxonomyBody = (values: TaxonomyInput) => ({
  nom: values.nom,
  slug: values.slug || slugify(values.nom),
  parent_id: values.parent_id ?? null,
  description: values.description || null,
  couleur: values.couleur || "#0E7490",
})

export const fetchCategories = () => api.get("/categories").then((r) => r.data)
export const fetchStatuts = () => api.get("/statuts").then((r) => r.data)
export const fetchThemes = () => api.get("/themes").then((r) => r.data)
export const fetchTextesThemes = () =>
  api.get("/textes-themes").then((r) => r.data)

export const addCategorie = (values: TaxonomyInput) =>
  api.post("/add-categorie", buildTaxonomyBody(values)).then((r) => r.data)

export const deleteCategories = (ids: (string | number)[]) =>
  api.delete("/delete-categories", { data: { ids } }).then((r) => r.data)

export const addStatut = (values: TaxonomyInput) =>
  api.post("/add-statut", buildTaxonomyBody(values)).then((r) => r.data)

export const deleteStatuts = (ids: (string | number)[]) =>
  api.delete("/delete-statuts", { data: { ids } }).then((r) => r.data)

export const addTheme = (values: TaxonomyInput) =>
  api.post("/add-theme", buildTaxonomyBody(values)).then((r) => r.data)

export const deleteThemes = (ids: (string | number)[]) =>
  api.delete("/delete-themes", { data: { ids } }).then((r) => r.data)
// Modification des éléments existants (conserve leurs associations SQL).
export const updateCategorie = (id: number, values: TaxonomyInput) =>
  api.put(`/update-categorie/${id}`, buildTaxonomyBody(values)).then((r) => r.data)
export const updateStatut = (id: number, values: TaxonomyInput) =>
  api.put(`/update-statut/${id}`, buildTaxonomyBody(values)).then((r) => r.data)
export const updateTheme = (id: number, values: TaxonomyInput) =>
  api.put(`/update-theme/${id}`, buildTaxonomyBody(values)).then((r) => r.data)
