import api from "./client"

// ─── Statistiques, historiques, consommations ───────────────────────────────
export const fetchStats = () => api.get("/stats").then((r) => r.data)

export interface HistoriqueRecord {
  id: number
  texte_id: number | null
  texte_titre: string | null
  ancien_statut: string | null
  nouveau_statut: string | null
  numero_user: string | null
  date: string // ISO
}

export const fetchHistoriques = () =>
  api.get<HistoriqueRecord[]>("/historiques").then((r) => r.data)

export interface Consommation {
  id: number
  numero: string
  input: number
  output: number
  created_at: string
}

// mine = false (défaut) → consommation TOTALE de tous les utilisateurs
// mine = true            → uniquement les consommations de l'utilisateur connecté
export const fetchConsommations = (
  dateDebut?: string,
  dateFin?: string,
  mine: boolean = false
) => {
  const params: Record<string, string | boolean> = { mine }
  if (dateDebut) params.date_debut = dateDebut
  if (dateFin) params.date_fin = dateFin

  return api
    .get<Consommation[]>("/consommations", { params })
    .then((r) => r.data)
}