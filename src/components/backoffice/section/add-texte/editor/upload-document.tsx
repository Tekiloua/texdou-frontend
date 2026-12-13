import { useEffect, useState } from "react"
import { FileUp, X, FileText, Play, Loader2, ChartNoAxesColumn, FileInput, RotateCcw, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { FileAnalysis, PageProgress } from "./useDocumentAnalysis"
import { fetchTexteDocumentQualites, getLinkedDocumentId } from "@/api/api"

interface UploadDocumentProps {
  files: File[]
  onFilesChange: (files: File[]) => void
  analyses: Map<string, FileAnalysis>
  onAnalyze: (file: File) => void
  onInsert: (file: File) => void
  keyFor: (file: File) => string
  disabled?: boolean
  texteId?: string
}

// ── Miniatures des fichiers importés (image et PDF) ─────────────────────────
// pdfjs-dist est chargé dynamiquement et mis en cache dans ce module (pas
// besoin de le recharger à chaque miniature) : ça évite d'alourdir le bundle
// initial pour une fonctionnalité qui ne sert qu'à l'aperçu du formulaire.
// Le worker est chargé depuis un CDN pour éviter d'avoir à configurer le
// bundler (Vite) pour copier le fichier worker en asset séparé.
let pdfjsLoader: Promise<typeof import("pdfjs-dist")> | null = null
function loadPdfJs() {
  if (!pdfjsLoader) {
    pdfjsLoader = import("pdfjs-dist").then((pdfjs) => {
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`
      return pdfjs
    })
  }
  return pdfjsLoader
}

// Rend la première page d'un PDF dans un <canvas> hors-écran et retourne une
// data URL PNG, utilisable comme n'importe quelle image de miniature.
async function renderPdfThumbnail(file: File): Promise<string> {
  const pdfjs = await loadPdfJs()
  const buffer = await file.arrayBuffer()
  const pdf = await pdfjs.getDocument({ data: buffer }).promise
  const page = await pdf.getPage(1)
  const viewport = page.getViewport({ scale: 1 })
  // On cible ~200px de large pour une miniature nette sans être trop lourde.
  const scale = 200 / viewport.width
  const scaledViewport = page.getViewport({ scale })

  const canvas = document.createElement("canvas")
  canvas.width = scaledViewport.width
  canvas.height = scaledViewport.height
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Contexte canvas indisponible")

  await page.render({ canvas, viewport: scaledViewport }).promise

  return canvas.toDataURL("image/png")
}

// Miniature d'un fichier importé : image (aperçu direct) ou PDF (rendu de la
// première page). En cas d'échec du rendu PDF (pdfjs-dist absent du projet,
// ou fichier corrompu), on retombe sur une carte avec icône plutôt que de
// planter l'aperçu.
function FileThumbnail({ file }: { file: File }) {
  const isImage = file.type.startsWith("image/")
  const isPdf = file.type === "application/pdf"
  const [thumbUrl, setThumbUrl] = useState<string | null>(null)
  const [pdfError, setPdfError] = useState(false)

  useEffect(() => {
    if (isImage) {
      const url = URL.createObjectURL(file)
      setThumbUrl(url)
      return () => URL.revokeObjectURL(url)
    }
    if (isPdf) {
      let cancelled = false
      setPdfError(false)
      renderPdfThumbnail(file)
        .then((dataUrl) => {
          if (!cancelled) setThumbUrl(dataUrl)
        })
        .catch((err) => {
          console.error("Aperçu PDF impossible :", err)
          if (!cancelled) setPdfError(true)
        })
      return () => {
        cancelled = true
      }
    }
  }, [file, isImage, isPdf])

  if (thumbUrl) {
    return (
      <img
        src={thumbUrl}
        alt={file.name}
        className="h-full w-full object-cover"
      />
    )
  }

  // Repli (PDF pas encore rendu, en erreur, ou type de fichier inattendu).
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted text-muted-foreground">
      <FileText className="h-6 w-6" />
      {isPdf && !pdfError && <span className="text-[10px]">Génération…</span>}
    </div>
  )
}

// ── Zone d'import de documents source (images, PDF) ─────────────────────────
// Composant autonome, séparé de LexicalDocEditor : gère la grille de
// miniatures des fichiers déjà importés et la zone de dépôt permettant d'en
// ajouter d'autres. Ne connaît rien de l'éditeur Lexical — uniquement de la
// liste de `File[]` qu'il fait vivre via `onFilesChange`, et déclenche
// optionnellement `onFilePicked` pour chaque nouveau fichier (analyse de
// qualité en direct, voir useDocumentAnalysis).
export function UploadDocument({
  files,
  onFilesChange,
  analyses,
  onAnalyze,
  onInsert,
  keyFor,
  disabled = false,
  texteId,
}: UploadDocumentProps) {
  // Les qualités enregistrées sont disponibles avant toute nouvelle analyse.
  // Aucun VLM n'est déclenché ici : la réanalyse reste exclusivement manuelle.
  const [savedQualities, setSavedQualities] = useState<Map<number, PageProgress[]>>(new Map())
  const documentIds = files.map(getLinkedDocumentId).filter((id): id is number => id !== undefined)
  const documentIdsKey = [...new Set(documentIds)].sort((a, b) => a - b).join(",")
  useEffect(() => {
    let cancelled = false
    const ids = documentIdsKey ? documentIdsKey.split(",").map(Number) : []
    if (!ids.length) {
      setSavedQualities(new Map())
      return
    }
    if (!texteId) return
    Promise.allSettled(ids.map((id) => fetchTexteDocumentQualites(texteId, id)))
      .then((results) => {
        if (cancelled) return
        const qualityMap = new Map<number, PageProgress[]>()
        results.forEach((result, index) => {
          if (result.status === "rejected") {
            console.error(`Qualités du document ${ids[index]} indisponibles :`, result.reason)
            return
          }
          const pages = result.value
          qualityMap.set(ids[index], pages.map((p) => ({
            page: p.page,
            totalPages: pages.length,
            status: "done" as const,
            score: p.score,
            blur: p.blur,
            skew: p.skew,
            noise_score: p.noise_score,
            black_pixel_ratio: p.black_pixel_ratio,
            entropy: p.entropy,
            brightness: p.brightness,
          })))
        })
        setSavedQualities(qualityMap)
      })
    return () => { cancelled = true }
  }, [documentIdsKey, texteId])

  return (
    <div className="border-b border-foreground/20 bg-muted px-5 py-3">
      <p className="mb-2 text-xs font-semibold tracking-wide text-foreground/70 uppercase">
        Documents source (images, PDF)
      </p>

      {/* Chaque document garde ses actions à l'extérieur de la carte,
          dans une colonne distincte à droite, sans rognage du HoverCard. */}
      {files.length > 0 && (
        <div className="mb-3 grid grid-cols-1 gap-x-5 gap-y-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {files.map((file, index) => {
            const entry = analyses.get(keyFor(file))
            const isRunning = entry?.status === "queued" || entry?.status === "processing"
            const isDone = entry?.status === "done"
            const storedPages = savedQualities.get(getLinkedDocumentId(file) ?? -1) ?? []
            const qualityPages: PageProgress[] = isDone ? entry.pages : storedPages
            const hasQuality = qualityPages.length > 0 && !isRunning
            const hasText = isDone && entry.pages.some((p) => Boolean(p.text?.trim()))
            // Les actions utilisables ressortent nettement ; les actions bloquées
            // restent sobres. Uniquement des tokens de couleur Shadcn/UI.
            const actionBase =
              "size-10 rounded-xl border shadow-sm transition-all duration-200 " +
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 " +
              "enabled:hover:-translate-y-0.5 enabled:hover:shadow-md " +
              "disabled:cursor-not-allowed disabled:border-border disabled:bg-muted " +
              "disabled:text-muted-foreground/45 disabled:opacity-55 disabled:shadow-none"
            const actionStrong =
              `${actionBase} border-primary bg-primary text-primary-foreground ` +
              "enabled:hover:border-primary/90 enabled:hover:bg-primary/90"
            const actionReady =
              `${actionBase} border-primary/50 bg-primary/15 text-primary ` +
              "ring-1 ring-primary/15 enabled:hover:bg-primary/25"
            const actionDestructive =
              `${actionBase} border-destructive/50 bg-destructive/10 text-destructive ` +
              "ring-1 ring-destructive/15 enabled:hover:border-destructive " +
              "enabled:hover:bg-destructive enabled:hover:text-destructive-foreground"

            return (
              <div
                key={`${file.name}-${file.lastModified}-${index}`}
                className="group flex min-w-0 items-center gap-3"
              >
                {/* Carte du document : pas de boutons intégrés à l'aperçu. */}
                <div className="relative aspect-square min-w-0 flex-1 overflow-hidden rounded-xl border border-border bg-background shadow-sm">
                  <FileThumbnail file={file} />
                  <div className="absolute inset-x-0 bottom-0 truncate bg-foreground/80 px-2 py-1.5 text-[10px] text-background">
                    {file.name}
                  </div>
                </div>

                {/* Quatre actions externes, disposées verticalement à droite. */}
                <div className="z-10 flex shrink-0 flex-col items-center gap-4 pr-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className={actionStrong}
                        disabled={isRunning || disabled}
                        onClick={() => onAnalyze(file)}
                        aria-label={isDone ? "Relancer l'analyse VLM" : "Analyser avec le VLM"}
                      >
                        {isRunning ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : isDone ? (
                          <RotateCcw className="size-4" />
                        ) : (
                          <Play className="size-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      {isDone ? "Relancer l'analyse VLM" : "Analyser (VLM + qualité)"}
                    </TooltipContent>
                  </Tooltip>

                  <HoverCard openDelay={150} closeDelay={150}>
                    <HoverCardTrigger asChild>
                      <span tabIndex={hasQuality ? 0 : -1} className="inline-flex">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className={hasQuality ? actionReady : actionBase}
                          disabled={!hasQuality}
                          aria-label="Voir la qualité des pages"
                          onClick={(e) => e.preventDefault()}
                        >
                          <ChartNoAxesColumn className="size-4" />
                        </Button>
                      </span>
                    </HoverCardTrigger>
                    {hasQuality && (
                      <HoverCardContent
                        side="left"
                        align="center"
                        sideOffset={14}
                        className="max-h-[min(28rem,75vh)] w-[340px] max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-lg"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <h4 className="text-sm font-semibold text-foreground">Qualité du document</h4>
                            <p className="truncate text-xs text-muted-foreground" title={file.name}>{file.name}</p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary">
                            <CheckCircle2 className="size-3.5" />
                            Analysé
                          </span>
                        </div>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {qualityPages.length} page{qualityPages.length > 1 ? "s" : ""} analysée{qualityPages.length > 1 ? "s" : ""}
                        </p>
                        <div className="mt-3 divide-y divide-border border-t border-border">
                          {qualityPages.map((pg) => {
                            const score = typeof pg.score === "number" && Number.isFinite(pg.score)
                              ? Math.max(0, Math.min(100, pg.score))
                              : null
                            const lowScore = score !== null && score < 40
                            return (
                              <section key={pg.page} className="space-y-3 py-3 first:pt-3 last:pb-0">
                                <div className="flex items-center justify-between gap-3">
                                  <span className="text-sm font-medium text-foreground">Page {pg.page}</span>
                                  <span className={`text-xs font-semibold tabular-nums ${lowScore ? "text-destructive" : "text-primary"}`}>
                                    {score === null ? "Score indisponible" : `${score.toFixed(1)} / 100`}
                                  </span>
                                </div>
                                <div
                                  className="h-1 overflow-hidden rounded-full bg-muted"
                                  role="progressbar"
                                  aria-label={`Qualité de la page ${pg.page}`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={score ?? undefined}
                                >
                                  <div
                                    className={`h-full rounded-full ${lowScore ? "bg-destructive" : "bg-primary"}`}
                                    style={{ width: `${score ?? 0}%` }}
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-x-5 gap-y-2.5">
                                  {[
                                    ["Netteté", pg.blur?.toFixed(2) ?? "—"],
                                    ["Inclinaison", pg.skew == null ? "—" : `${pg.skew.toFixed(2)}°`],
                                    ["Bruit", pg.noise_score?.toFixed(2) ?? "—"],
                                    ["Pixels noirs", pg.black_pixel_ratio?.toFixed(2) ?? "—"],
                                    ["Entropie", pg.entropy?.toFixed(2) ?? "—"],
                                    ["Luminosité", pg.brightness == null ? "—" : `${pg.brightness.toFixed(2)}%`],
                                  ].map(([label, value]) => (
                                    <div key={label} className="min-w-0 space-y-0.5">
                                      <p className="text-[11px] text-muted-foreground">{label}</p>
                                      <p className="text-sm font-medium tabular-nums text-foreground">{value}</p>
                                    </div>
                                  ))}
                                </div>
                              </section>
                            )
                          })}
                        </div>
                      </HoverCardContent>
                    )}
                  </HoverCard>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="inline-flex">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className={hasText ? actionStrong : actionBase}
                          disabled={!hasText || disabled}
                          onClick={() => onInsert(file)}
                          aria-label="Insérer le texte extrait dans l'éditeur"
                        >
                          <FileInput className="size-4" />
                        </Button>
                      </span>
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      Insérer le texte VLM dans l'éditeur
                    </TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className={actionDestructive}
                        disabled={disabled}
                        onClick={() => onFilesChange(files.filter((_, i) => i !== index))}
                        aria-label={`Retirer ${file.name}`}
                      >
                        <X className="size-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">Retirer le document</TooltipContent>
                  </Tooltip>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Zone de dépôt, toujours visible pour permettre d'ajouter d'autres fichiers */}
      <label
        htmlFor="files-upload-inline"
        className={`flex ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"} items-center gap-3 rounded-lg border-2 border-dashed border-primary bg-primary/5 px-4 py-3 text-sm transition-colors hover:bg-primary/10`}
      >
        <FileUp className="h-5 w-5 shrink-0 text-primary" />
        <span className="text-foreground">
          Cliquez pour joindre des fichiers (plusieurs autorisés)
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          Formats : images, .pdf
        </span>
        <input
          id="files-upload-inline"
          type="file"
          accept="application/pdf,.pdf,image/*"
          multiple
          disabled={disabled}
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? [])
            if (picked.length === 0) return
            onFilesChange([...files, ...picked])
            // Import seul : analyse VLM et qualité uniquement sur clic.
            // Permet de réimporter un fichier du même nom juste après
            // l'avoir retiré (sinon le navigateur ignore l'événement
            // "change" si la sélection est identique à la précédente).
            e.target.value = ""
          }}
        />
      </label>
    </div>
  )
}