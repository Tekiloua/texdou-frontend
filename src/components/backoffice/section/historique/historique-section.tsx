import { useMemo, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  FilePenLine,
  FileText,
  History,
  Search,
  SearchX,
  ArrowRight,
  AlertCircle,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { INPUT } from "./form-styles"
import { fetchHistoriques, type HistoriqueRecord } from "@/api/api"
import { decodeTitle } from "@/hooks/decode-html"

// ─── Types d'affichage ──────────────────────────────────────────────────────
// L'historique ne trace pour l'instant que les changements de statut d'un
// texte (cf. PUT /textes/{id} côté backend). On garde une forme d'entrée
// générique proche de celle utilisée précédemment pour faciliter une
// éventuelle extension future (documents, utilisateurs...).

interface HistoriqueEntry {
  id: number
  cible: string
  auteur: string
  date: string // ISO
  ancien: string | null
  nouveau: string | null
}

function toEntry(record: HistoriqueRecord): HistoriqueEntry {
  return {
    id: record.id,
    cible: record.texte_titre ?? `Texte #${record.texte_id ?? "?"}`,
    auteur: record.numero_user ?? "Système",
    date: record.date,
    ancien: record.ancien_statut,
    nouveau: record.nouveau_statut,
  }
}

// ─── Helpers de date ────────────────────────────────────────────────────────

function formatDateLabel(iso: string) {
  const date = new Date(iso)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  if (sameDay(date, today)) return "Aujourd'hui"
  if (sameDay(date, yesterday)) return "Hier"

  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

function groupByDay(entries: HistoriqueEntry[]) {
  const groups: { label: string; entries: HistoriqueEntry[] }[] = []

  for (const entry of entries) {
    const label = formatDateLabel(entry.date)
    const existing = groups.find((g) => g.label === label)
    if (existing) existing.entries.push(entry)
    else groups.push({ label, entries: [entry] })
  }

  return groups
}

const STATUT_VARIANT: Record<string, "default" | "secondary" | "outline"> = {
  Brouillon: "secondary",
  Publié: "default",
}

function StatutBadge({ statut }: { statut: string | null }) {
  return (
    <Badge variant={STATUT_VARIANT[statut ?? ""] ?? "outline"}>
      {statut ?? "—"}
    </Badge>
  )
}

function shorten(text: string, max = 150) {
  return text.length > max ? `${text.slice(0, max)}…` : text
}

// ─── Composant principal ──────────────────────────────────────────────────────

export const HistoriqueSection = () => {
  const [search, setSearch] = useState("")

  const {
    data: historiques,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["historiques"],
    queryFn: fetchHistoriques,
    staleTime: 30_000,
  })

  const filtered = useMemo(() => {
    const entries = (historiques ?? []).map(toEntry)
    const q = search.trim().toLowerCase()

    return entries
      .filter(
        (e) =>
          q === "" ||
          e.cible.toLowerCase().includes(q) ||
          e.auteur.toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [historiques, search])

  const groups = groupByDay(filtered)

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto bg-background p-6 sm:p-8">
      {/* ── Titre ── */}
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <History className="size-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Historique</h1>
          <p className="text-sm text-muted-foreground">
            Journal des changements de statut effectués sur les textes
          </p>
        </div>
      </div>

      {/* ── Recherche ── */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Rechercher un texte ou un auteur…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className={`h-10 pl-9 ${INPUT}`}
        />
      </div>

      {/* ── États de chargement / erreur ── */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
      )}

      {isError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="size-4 shrink-0" />
          Impossible de charger l'historique
          {error instanceof Error ? ` : ${error.message}` : ""}
        </div>
      )}

      {/* ── Timeline ── */}
      {!isLoading && !isError && (
        <>
          {groups.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <SearchX className="size-5" />
                </div>
                <p className="text-sm font-medium">Aucune action</p>
                <p className="text-sm text-muted-foreground">
                  Aucune action ne correspond à ces critères.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-8">
              {groups.map((group) => (
                <section key={group.label}>
                  <h2 className="mb-3 text-sm font-semibold text-muted-foreground">
                    {group.label}
                  </h2>

                  <div className="relative pl-6">
                    {/* Ligne verticale de la timeline */}
                    <div className="absolute top-2 bottom-2 left-[7px] w-px bg-border" />

                    <div className="space-y-3">
                      {group.entries.map((entry) => (
                        <div key={entry.id} className="relative">
                          {/* Point sur la timeline */}
                          <span className="absolute top-4 -left-6 size-3.5 rounded-full bg-primary ring-4 ring-background" />

                          <Card className="py-0">
                            <CardContent className="flex items-start justify-between gap-4 px-4 py-3">
                              <div className="flex min-w-0 items-start gap-3">
                                <FileText className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                <div className="min-w-0">
                                  <p className="text-sm font-medium break-words">
                                    {shorten(decodeTitle(entry.cible))}
                                  </p>
                                  <p className="mt-0.5 text-xs text-muted-foreground">
                                    Texte · par{" "}
                                    <span className="font-medium text-foreground">
                                      {entry.auteur}
                                    </span>
                                  </p>

                                  <div className="mt-2 flex items-center gap-2 text-xs">
                                    <span className="text-muted-foreground">
                                      Statut
                                    </span>
                                    {entry.ancien && (
                                      <>
                                        <StatutBadge statut={entry.ancien} />
                                        <ArrowRight className="size-3 text-muted-foreground" />
                                      </>
                                    )}
                                    <StatutBadge statut={entry.nouveau} />
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 flex-col items-end gap-1.5">
                                <Badge variant="outline" className="gap-1">
                                  <FilePenLine className="size-3" />
                                  Modification
                                </Badge>
                                <span className="text-xs text-muted-foreground tabular-nums">
                                  {formatTime(entry.date)}
                                </span>
                              </div>
                            </CardContent>
                          </Card>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}