import * as React from "react"
import { Sparkles, Pencil, Filter, FileText } from "lucide-react"
import { Link } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { decodeTitle } from "@/hooks/decode-html"
import type { TexteRow } from "./textes-section"
import {
  fetchQualitesDocument,
  type DocumentType,
  type QualiteDocumentType,
} from "@/api/api"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/components/ui/tooltip"
import { useAuthStore } from "@/store/useAuthStore"

// Classes partagées (tokens shadcn) — identiques à la page "Statut de texte".
const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"

// Utilise les variables de thème plutôt que des couleurs claires figées.
const STATUT_STYLES: Record<string, string> = {
  "En vigueur": "border-primary/30 bg-primary/10 text-primary",
  "Abrogé": "border-border bg-muted text-muted-foreground",
  "Suspendu": "border-secondary bg-secondary text-secondary-foreground",
}
const STATUT_STYLES_DEFAULT = "border-border bg-muted text-muted-foreground"

export const TextesTable = React.memo(function TextesTable({
  items,
  selected,
  onToggleOne,
  onToggleAll,
  onAskTogglePublish,
  onAskToggleRag,
  onResetFilters,
  documentsByTexte,
  isApplyingFilters,
}: {
  items: TexteRow[]
  selected: Set<string>
  onToggleOne: (id: string) => void
  onToggleAll: () => void
  onAskTogglePublish: (id: string, titre: string, current: number) => void
  onAskToggleRag: (id: string, titre: string, current: number) => void
  onResetFilters: () => void
  documentsByTexte: Map<string, DocumentType[]>
  isApplyingFilters?: boolean
}) {
  const ids = items.map((t) => t.id)
  const allChecked = ids.length > 0 && ids.every((id) => selected.has(id))
  const { user } = useAuthStore()
  const canManage = user?.role !== "normal"
  const columnCount = canManage ? 9 : 5

  return (
    <>
      <div className="mx-2 mb-3 overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm sm:mx-4">
        <div className="max-h-[70vh] overflow-auto [&_[data-slot=table-container]]:overflow-visible">
          <Table className="w-full min-w-[1000px] border-collapse text-sm">
            <TableHeader className="sticky top-0 z-20 bg-muted/95 backdrop-blur-sm">
              <TableRow className="border-b border-border hover:bg-transparent">
                {canManage && (
                  <TableHead className="w-12 pl-5">
                    <Checkbox
                      checked={allChecked}
                      onCheckedChange={onToggleAll}
                      aria-label="Tout sélectionner"
                      className="border-foreground/40"
                    />
                  </TableHead>
                )}
                <TableHead className="min-w-64 font-semibold text-foreground">Titre</TableHead>
                <TableHead className="min-w-32 font-semibold text-foreground">Catégorie</TableHead>
                <TableHead className="min-w-36 font-semibold text-foreground">Statut</TableHead>
                <TableHead className="min-w-48 font-semibold text-foreground">Thèmes</TableHead>
                <TableHead className="min-w-32 whitespace-nowrap font-semibold text-foreground">Mise en vigueur</TableHead>
                {canManage && <TableHead className="w-20 text-center font-semibold text-foreground">Public</TableHead>}
                {canManage && <TableHead className="w-20 text-center font-semibold text-foreground">RAG</TableHead>}
                {canManage && <TableHead className="w-28 text-right font-semibold text-foreground">Action</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isApplyingFilters
                ? Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={`skeleton-${i}`}>
                      {Array.from({ length: columnCount }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-5 w-4/5 rounded-md" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                : items.map((t) => {
                    const checked = selected.has(t.id)
                    const title = decodeTitle(t.titre)
                    return (
                      <React.Fragment key={t.id}>
                        <TableRow className={cn("border-b-0 transition-colors hover:bg-muted/40", checked && "bg-primary/5 hover:bg-primary/10")}>
                          {canManage && (
                            <TableCell className="pl-5 align-middle">
                              <Checkbox
                                className="border-foreground/40"
                                checked={checked}
                                onCheckedChange={() => onToggleOne(t.id)}
                                aria-label={`Sélectionner ${title}`}
                              />
                            </TableCell>
                          )}
                          <TableCell className="max-w-80 py-4 align-middle">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Link
                                  to={`/douane/texdou/${t.id}`}
                                  className="block max-w-72 truncate font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                                >
                                  {title}
                                </Link>
                              </TooltipTrigger>
                              <TooltipContent side="top" className="max-w-sm break-words">{title}</TooltipContent>
                            </Tooltip>
                          </TableCell>
                          <TableCell className="align-middle text-muted-foreground">{t.categorie}</TableCell>
                          <TableCell className="align-middle">
                            <Badge variant="outline" className={cn("w-fit gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium", STATUT_STYLES[t.statut] ?? STATUT_STYLES_DEFAULT)}>
                              <span className="size-1.5 rounded-full bg-current" />
                              {t.statut}
                            </Badge>
                          </TableCell>
                          <TableCell className="max-w-56 align-middle">
                            {t.themes.length ? (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span tabIndex={0} className="block max-w-52 cursor-help truncate text-muted-foreground underline decoration-dotted underline-offset-4">
                                    {t.themes.join(", ")}
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-sm break-words">{t.themes.join(", ")}</TooltipContent>
                              </Tooltip>
                            ) : <span className="text-muted-foreground">—</span>}
                          </TableCell>
                          <TableCell className="whitespace-nowrap align-middle text-muted-foreground">{t.dateMiseEnVigueur || "—"}</TableCell>
                          {canManage && (
                            <TableCell className="text-center align-middle">
                              <Checkbox
                                className="mx-auto border-foreground/40"
                                checked={t.publish === 1}
                                onCheckedChange={() => onAskTogglePublish(t.id, t.titre, t.publish)}
                                aria-label={`Rendre public ${title}`}
                              />
                            </TableCell>
                          )}
                          {canManage && (
                            <TableCell className="text-center align-middle">
                              {t.hasDocuments ? (
                                <Checkbox
                                  className="mx-auto border-foreground/40"
                                  checked={t.rag === 1}
                                  onCheckedChange={() => onAskToggleRag(t.id, t.titre, t.rag)}
                                  aria-label={`Inclure ${title} dans le RAG`}
                                />
                              ) : <span className="text-xs text-muted-foreground italic">Non dispo.</span>}
                            </TableCell>
                          )}
                          {canManage && (
                            <TableCell className="text-right align-middle">
                              <Link
                                to={`/douane/backoffice/edit-texte/${t.id}`}
                                className={`inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors ${BTN_OUTLINE}`}
                                aria-label={`Modifier ${title}`}
                              >
                                <Pencil className="size-3.5" /> Modifier
                              </Link>
                            </TableCell>
                          )}
                        </TableRow>
                        <TableRow className="border-b bg-muted/10 hover:bg-muted/20">
                          <TableCell colSpan={columnCount} className="px-0 py-0">
                            <TexteDocumentsAccordion documents={documentsByTexte.get(t.id) ?? []} />
                          </TableCell>
                        </TableRow>
                      </React.Fragment>
                    )
                  })}
            </TableBody>
          </Table>
        </div>
      </div>

      {items.length === 0 && !isApplyingFilters && (
        <div className="mx-4 flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
          {/* <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground"><Sparkles className="size-6" /></span> */}
          <p className="text-sm font-medium">Aucun texte ne correspond à ces filtres</p>
          <p className="max-w-sm text-sm text-muted-foreground">Ajustez votre recherche ou réinitialisez les filtres.</p>
          <Button variant="outline" className={BTN_OUTLINE} onClick={onResetFilters}>
            <Filter className="size-4" /> Réinitialiser les filtres
          </Button>
        </div>
      )}
    </>
  )
})

// ─── Documents liés à un texte ───────────────────────────────────────────────
// Accordéon ouvert par défaut, listant simplement les documents liés à ce
// texte (reçus en props, déjà chargés en bulk par TextesSection). Chaque
// document est lui-même un accordéon imbriqué : à l'ouverture, on charge
// (et affiche en tableau) les métriques de qualité de chacune de ses pages.

// ─── Documents liés à un texte ───────────────────────────────────────────────
// Accordéon ouvert par défaut, listant simplement les documents liés à ce
// texte (reçus en props, déjà chargés en bulk par TextesSection). Chaque
// document est cliquable et ouvre un Dialog affichant le détail qualité de
// ses pages (chargé à l'ouverture du dialog).

function TexteDocumentsAccordion({ documents }: { documents: DocumentType[] }) {
  const [openDocument, setOpenDocument] = React.useState<DocumentType | null>(
    null
  )

  if (documents.length === 0) return null

  return (
    <>
      <Accordion
        type="single"
        collapsible
        // defaultValue="documents"
        className="px-6 pb-3"
      >
        <AccordionItem value="documents" className="border-none">
          <AccordionTrigger className="py-1 text-xs font-medium text-muted-foreground uppercase hover:no-underline">
            Documents liés ({documents.length})
          </AccordionTrigger>
          <AccordionContent>
            <div className="flex flex-col gap-1.5 pt-1">
              {documents.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setOpenDocument(doc)}
                  className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-left transition-colors hover:bg-accent"
                >
                  <FileText className="size-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate text-sm text-foreground">
                    {doc.nom?.substring(0, 50) ?? "—"}
                  </span>
                </button>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <Dialog
        open={openDocument !== null}
        onOpenChange={(open) => !open && setOpenDocument(null)}
      >
        <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-6xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <span className="truncate">{openDocument?.nom ?? "—"}</span>
            </DialogTitle>
            <DialogDescription>Métriques de qualité par page</DialogDescription>
          </DialogHeader>

          {openDocument && (
            <DocumentQualiteTable documentId={openDocument.id} />
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// ─── Qualité d'un document (par page) ────────────────────────────────────────
// Chargée uniquement à l'ouverture de l'accordéon du document (montage du
// composant → déclenchement du useQuery). Résultat mis en cache par React
// Query, donc pas de refetch si on referme/rouvre l'accordéon.

function DocumentQualiteTable({ documentId }: { documentId: number }) {
  const { data, isLoading, error } = useQuery<QualiteDocumentType[]>({
    queryKey: ["qualites-documents", documentId],
    queryFn: () => fetchQualitesDocument(documentId),
  })

  if (isLoading) {
    return (
      <div className="flex flex-col gap-1.5 pb-2">
        <Skeleton className="h-6 w-full" />
        <Skeleton className="h-6 w-full" />
      </div>
    )
  }

  if (error || !data || data.length === 0) {
    return (
      <p className="pb-2 text-xs text-muted-foreground italic">
        Aucune donnée de qualité pour ce document.
      </p>
    )
  }

  return (
    <div className="flex w-full flex-col gap-3 pb-3">
      {data.map((q) => (
        <div
          key={q.id}
          className="w-full rounded-lg border bg-card p-3"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Page {q.page}
            </span>
            <Badge
              variant="outline"
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-medium",
                q.score >= 70
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : q.score >= 40
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-rose-200 bg-rose-50 text-rose-700"
              )}
            >
              Score {q.score}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-6">
            <QualiteMetric label="Netteté" value={q.blur.toFixed(2)} />
            <QualiteMetric label="Inclinaison" value={`${q.skew}°`} />
            <QualiteMetric label="Bruit" value={q.noise_score} />
            <QualiteMetric label="Pixels noirs" value={q.black_pixel_ratio} />
            <QualiteMetric label="Entropie" value={q.entropy} />
            <QualiteMetric label="Luminosité" value={`${q.brightness}%`} />
          </div>
        </div>
      ))}
    </div>
  )
}

function QualiteMetric({
  label,
  value,
}: {
  label: string
  value: string | number
}) {
  return (
    <div className="flex items-center gap-0.5">
      <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label} :
      </span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  )
}