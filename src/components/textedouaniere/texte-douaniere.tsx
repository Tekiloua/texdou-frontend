import { useLocation, Link } from "react-router"
import {
  ArrowRight,
  LoaderCircle,
  FileText,
  Calendar,
  LogIn,
} from "lucide-react"
import { Filtre } from "../Filter/filtre"
import { useEffect, useState } from "react"
import {
  fetchTextesPublics,
  fetchCategories,
  fetchStatuts,
  fetchThemes,
  fetchTextes,
} from "@/api/api"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import type { TexteType, CategorieType, StatutType, ThemeType } from "@/types"
import { useFilteredTextes } from "@/hooks/useFiltre"
import { useFiltre } from "@/store/useFiltre"
import { decodeTitle } from "@/hooks/decode-html"
import { format } from "date-fns"
import { fr } from "date-fns/locale"
import { useAuthStore } from "@/store/useAuthStore"

// Category header accent colours (matching the teal/green from reference image)
const catAccents = [
  "var(--primary)",
  // , "#0F6E56", "#854F0B", "#7C3AED"
]
const catHeaderBg = [
  "bg-primary",
  // "bg-[#0F6E56]",
  // "bg-[#854F0B]",
  // "bg-[#7C3AED]",
]

const statusStyles: Record<
  number,
  { label: string; bg: string; text: string; dot: string }
> = {
  1: { label: "En projet", bg: "#FAEEDA", text: "#854F0B", dot: "#BA7517" },
  2: { label: "En vigueur", bg: "#DCFCE7", text: "#166534", dot: "#16A34A" },
  3: { label: "Abrogé", bg: "#FEE2E2", text: "#991B1B", dot: "#EF4444" },
}

// ── Texte ──────────────────────────────────────────────────────────────
const Texte = ({
  id,
  titre,
  resume,
  signataires = [],
  date_mise_en_vigueur,
  statut_id,
  categorie_id,
  index = 0,
}: TexteType & { index?: number }) => {
  const queryClient = useQueryClient()

  const { data: dataCategories } = useQuery<CategorieType[]>({
    queryKey: ["categories"],
    queryFn: fetchCategories,
    initialData: () =>
      queryClient.getQueryData<CategorieType[]>(["categories"]),
  })
  const { data: dataStatuts } = useQuery<StatutType[]>({
    queryKey: ["statuts"],
    queryFn: fetchStatuts,
    initialData: () => queryClient.getQueryData<StatutType[]>(["statuts"]),
  })

  const categorie = dataCategories?.find((c) => c.id === categorie_id)?.nom
  const statut = dataStatuts?.find((s) => s.id === statut_id)
  const statusStyle = statusStyles[statut_id ?? 0] ?? {
    label: "—",
    bg: "#F1F5F9",
    text: "#64748B",
    dot: "#94A3B8",
  }

  const headerBg = catHeaderBg[index % catHeaderBg.length]
  const accent = catAccents[index % catAccents.length]

  return (
    <Link
      to={`/douane/texdou/${id}`}
      className="group flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground no-underline shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
      style={{ minHeight: 200 }}
    >
      {/* ── Card header band (like the teal band in the reference) ── */}
      <div
        className={`${headerBg} flex items-center justify-between px-4 py-3`}
      >
        <div className="flex items-center gap-2">
          {categorie && (
            <span className="text-[13px] font-bold tracking-widest text-primary-foreground/90 uppercase">
              {categorie}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-primary-foreground/80">
          {date_mise_en_vigueur && (
            <span className="flex items-center gap-1 text-[13px] font-semibold">
              <Calendar className="size-3" />
              {format(date_mise_en_vigueur, "dd / MM / yyyy", { locale: fr })}
            </span>
          )}
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="line-clamp-2 text-center text-[14px] leading-snug font-bold text-card-foreground">
          {decodeTitle(titre)}
        </h2>
        <p className="line-clamp-3 flex-1 text-[14px] leading-relaxed text-card-foreground">
          {resume?.trim()
            ? decodeTitle(resume.slice(0, 200)) + "…"
            : "Aucun résumé disponible pour ce document."}
        </p>
      </div>

      {signataires.length > 0 && (
        <div className="mx-4 mb-3 flex items-center gap-2 border-t pt-2 text-xs text-muted-foreground">
          <div className="min-w-0 flex-1">
            <span className="text-muted-foreground">Signataire : </span>
            <span className="font-semibold">
              {signataires[0].nom || "Nom non renseigné"}
            </span>
            {signataires[0].titre && (
              <div className="truncate">{signataires[0].titre}</div>
            )}
          </div>
          {signataires.length > 1 && (
            <span
              className="rounded bg-muted px-2 py-1 font-semibold"
              title={signataires
                .slice(1)
                .map((s) => [s.nom, s.titre].filter(Boolean).join(" — "))
                .join("\n")}
            >
              +{signataires.length - 1}
            </span>
          )}
        </div>
      )}
      {/* ── Footer ── */}
      <div className="flex flex-row-reverse items-center justify-between border-t px-4 py-2.5">
        {/* Status badge */}
        <span
          className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-bold"
          style={{ background: statusStyle.bg, color: statusStyle.text }}
        >
          <span
            className="inline-block size-1.5 rounded-full"
            style={{ background: statusStyle.dot }}
          />
          {statut?.nom ?? "—"}
        </span>

        {/* Read link */}
        <span
          className="flex items-center gap-1 text-[12px] font-bold transition-colors group-hover:underline"
          style={{ color: accent }}
        >
          En savoir plus
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  )
}

// ── DocumentList ───────────────────────────────────────────────────────────
const PAGES_PER_WINDOW = 10

export const TexteDouaniere = () => {
  const location = useLocation()
  const { updateCategorie, updateMotsCles, updateStatut, tri } = useFiltre()
  const [currentPage, setCurrentPage] = useState<number>(0)
  const [pageWindow, setPageWindow] = useState<number>(0) // which group of 10 page buttons is visible
  const { user } = useAuthStore()

  const {
    data: dataCategories,
    isLoading: isLoadingCategories,
    error: errorFetchCategories,
  } = useQuery<CategorieType[]>({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  })

  const {
    data: dataThemes,
    isLoading: isLoadingThemes,
    error: errorFetchThemes,
  } = useQuery<ThemeType[]>({ queryKey: ["themes"], queryFn: fetchThemes })

  const {
    data: dataStatuts,
    isLoading: isLoadingStatuts,
    error: errorFetchStatuts,
  } = useQuery<StatutType[]>({ queryKey: ["statuts"], queryFn: fetchStatuts })

  const {
    data: dataTextes,
    isLoading: isLoadingTextes,
    error: errorFetchTextes,
  } = useQuery<TexteType[]>({
    queryKey: user?.role && user.role !== "normal" ? ["textes"] : ["textes-publics"],
    queryFn: user?.role && user.role !== "normal" ? fetchTextes : fetchTextesPublics,
  })

  const nbDocInPage = 6
  const textesFiltres = useFilteredTextes(dataTextes || [])

  // Tri par date de mise en vigueur (les textes sans date vont toujours à la fin)
  const toTime = (d: string | number | Date | null | undefined) => {
    if (!d) return null
    const time = new Date(d).getTime()
    return isNaN(time) ? null : time
  }

  const dataTextesFiltered = [...textesFiltres].sort((a, b) => {
    const ta = toTime(a.date_mise_en_vigueur)
    const tb = toTime(b.date_mise_en_vigueur)
    if (ta === null && tb === null) return 0
    if (ta === null) return 1
    if (tb === null) return -1
    return tri === "recent" ? tb - ta : ta - tb
  })
  const nbPage = Math.ceil(dataTextesFiltered.length / nbDocInPage)

  useEffect(() => {
    if (currentPage >= nbPage) {
      setCurrentPage(0)
      setPageWindow(0)
    }
  }, [nbPage, currentPage])

  // Retour à la première page quand l'ordre de tri change
  useEffect(() => {
    setCurrentPage(0)
    setPageWindow(0)
  }, [tri])

  useEffect(() => {
    updateCategorie(undefined)
    updateStatut(undefined)
    updateMotsCles(undefined)
  }, [location])

  if (
    isLoadingTextes ||
    isLoadingCategories ||
    isLoadingStatuts ||
    isLoadingThemes
  )
    return (
      <div className="flex h-[90vh] w-full flex-col items-center justify-center gap-3 bg-background">
        <LoaderCircle className="size-6 animate-spin text-primary" />
        <p className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
          Chargement
        </p>
      </div>
    )

  if (
    errorFetchTextes ||
    errorFetchCategories ||
    errorFetchStatuts ||
    errorFetchThemes
  )
    return (
      <div className="flex h-[90vh] items-center justify-center bg-background text-sm font-semibold text-destructive">
        Une erreur est survenue.
      </div>
    )

  if (!dataTextes || !dataCategories || !dataStatuts || !dataThemes) return null

  const paginated = dataTextesFiltered.slice(
    currentPage * nbDocInPage,
    currentPage * nbDocInPage + nbDocInPage
  )

  return (
    <div className="min-h-screen bg-background px-4 py-8 md:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        {/* ── Page header ── */}
        <header className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Textes Douanières
            </h1>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3.5 py-1.5 text-[12px] font-medium text-foreground ring-1 ring-border">
              <FileText className="size-3.5" />
              {dataTextesFiltered.length} texte
              {dataTextesFiltered.length > 1 ? "s" : ""}
            </span>
            {!user ? (
              <Link
                to="/douane/manager"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground no-underline shadow-xs transition-all hover:bg-primary/90"
              >
                <LogIn className="size-3.5" />
                Connexion
              </Link>
            ): (
              <Link
                to="/douane/backoffice"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-1.5 text-[12px] font-medium text-primary-foreground no-underline shadow-xs transition-all hover:bg-primary/90"
              >
                <LogIn className="size-3.5" />
                Administration
              </Link>
            )}
          </div>
        </header>

        {/* ── Filter panel ── */}
        <div className="mb-7 overflow-hidden rounded-xl">
          <Filtre
            dataCategories={dataCategories}
            dataStatuts={dataStatuts}
            dataThemes={dataThemes}
            docTrouver={dataTextesFiltered.length}
          />
        </div>

        {/* ── Section header ── */}
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[13px] font-semibold text-foreground">
            Derniers documents
          </p>
          {nbPage > 1 && (
            <p className="text-[11px] font-semibold text-muted-foreground">
              Page {currentPage + 1} / {nbPage}
            </p>
          )}
        </div>

        {/* ── Grid ── */}
        {nbPage > 0 ? (
          <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
            {paginated.map((texte, i) => (
              <Texte
                key={texte.id ?? i}
                id={texte.id}
                index={i}
                titre={texte.titre}
                categorie_id={texte.categorie_id}
                date_mise_en_vigueur={texte.date_mise_en_vigueur}
                numero={texte.numero}
                resume={texte.resume}
                signataires={texte.signataires}
                statut_id={texte.statut_id}
              />
            ))}
          </div>
        ) : (
          <NoDocumentFound />
        )}

        {/* ── Pagination ── */}
        {nbPage > 1 &&
          (() => {
            const windowStart = pageWindow * PAGES_PER_WINDOW
            const windowEnd = Math.min(windowStart + PAGES_PER_WINDOW, nbPage)
            const hasPrevWindow = pageWindow > 0
            const hasNextWindow = windowEnd < nbPage

            const goToPage = (p: number) => {
              setCurrentPage(p)
              // keep the window in sync if needed (shouldn't happen normally but safety)
              const targetWindow = Math.floor(p / PAGES_PER_WINDOW)
              if (targetWindow !== pageWindow) setPageWindow(targetWindow)
            }

            return (
              <div className="mt-10 flex flex-col items-center gap-3">
                {/* Page buttons row */}
                <div className="flex items-center gap-1.5">
                  {/* ← previous window */}
                  <button
                    onClick={() => {
                      const newWindow = pageWindow - 1
                      setPageWindow(newWindow)
                      // jump to last page of the previous window
                      const lastPageOfWindow =
                        newWindow * PAGES_PER_WINDOW + PAGES_PER_WINDOW - 1
                      setCurrentPage(Math.min(lastPageOfWindow, nbPage - 1))
                    }}
                    disabled={!hasPrevWindow}
                    title="10 pages précédentes"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-solid border-foreground/30 bg-background text-base font-bold text-foreground shadow-xs transition-all hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-25"
                  >
                    «
                  </button>

                  {/* ← previous page */}
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 0}
                    title="Page précédente"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-solid border-foreground/30 bg-background text-base font-bold text-foreground shadow-xs transition-all hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-25"
                  >
                    ‹
                  </button>

                  {/* numbered page buttons (current window of 10) */}
                  {Array.from({ length: windowEnd - windowStart }, (_, i) => {
                    const pageIndex = windowStart + i
                    const isActive = currentPage === pageIndex
                    return (
                      <button
                        key={pageIndex}
                        onClick={() => goToPage(pageIndex)}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold transition-all ${
                          isActive
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
                        }`}
                      >
                        {pageIndex + 1}
                      </button>
                    )
                  })}

                  {/* → next page */}
                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === nbPage - 1}
                    title="Page suivante"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-solid border-foreground/30 bg-background text-base font-bold text-foreground shadow-xs transition-all hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-25"
                  >
                    ›
                  </button>

                  {/* → next window */}
                  <button
                    onClick={() => {
                      const newWindow = pageWindow + 1
                      setPageWindow(newWindow)
                      // jump to first page of the next window
                      setCurrentPage(newWindow * PAGES_PER_WINDOW)
                    }}
                    disabled={!hasNextWindow}
                    title="10 pages suivantes"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-solid border-foreground/30 bg-background text-base font-bold text-foreground shadow-xs transition-all hover:bg-accent hover:text-accent-foreground disabled:pointer-events-none disabled:opacity-25"
                  >
                    »
                  </button>
                </div>

                {/* Info line */}
                {/* <p className="text-[11px] font-semibold text-muted-foreground">
                Page{" "}
                <span className="font-extrabold text-muted-foreground">{currentPage + 1}</span>
                {" "}sur{" "}
                <span className="font-extrabold text-muted-foreground">{nbPage}</span>
                {nbPage > PAGES_PER_WINDOW && (
                  <span className="ml-2 text-muted-foreground">
                    — groupe {pageWindow + 1} / {Math.ceil(nbPage / PAGES_PER_WINDOW)}
                  </span>
                )}
              </p> */}
              </div>
            )
          })()}
      </div>
    </div>
  )
}

// ── Empty state ────────────────────────────────────────────────────────────
const NoDocumentFound = () => (
  <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-xl border bg-card shadow-sm">
    <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
      <FileText className="size-5 text-muted-foreground" />
    </div>
    <p className="text-[16px] font-semibold text-muted-foreground">
      Aucun texte trouvé
    </p>
  </div>
)