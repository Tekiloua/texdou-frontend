import { useState, useCallback } from "react"
import { useQuery } from "@tanstack/react-query"
import {
  chromaApi,
  type ChunkItem,
  type StatsResponse,
  type PaginatedChunks,
  type SourceItem,
} from "@/api/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Database,
  Eye,
  Loader2,
  Search,
  SearchX,
  X,
} from "lucide-react"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"

// ── Helpers ───────────────────────────────────────────────────────────────────

const ALL_SOURCES = "__all__"

function truncate(text: string | null, max = 150): string {
  if (!text) return "—"
  const cleaned = text
    .replace(/<!--.*?-->/gs, "")
    .replace(/\*+/g, "")
    .trim()
  return cleaned.length > max ? cleaned.slice(0, max) + "…" : cleaned
}

function basename(path: string | null): string {
  if (!path) return "—"
  return path.split(/[\\/]/).pop() ?? path
}

function buildPageWindow(current: number, total: number): number[] {
  const delta = 3
  const start = Math.max(1, current - delta)
  const end = Math.min(total, start + delta * 2)
  return Array.from({ length: end - start + 1 }, (_, i) => start + i)
}

// ── StatCard ──────────────────────────────────────────────────────────────────

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="min-w-44 flex-1 gap-1 px-5 py-4">
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      <span className="text-sm text-muted-foreground">{label}</span>
    </Card>
  )
}

// ── ChunkDialog ───────────────────────────────────────────────────────────────

function MetaField({
  label,
  value,
  mono = true,
  className = "",
}: {
  label: string
  value: string | number
  mono?: boolean
  className?: string
}) {
  return (
    <div className={`min-w-0 rounded-lg border bg-muted/40 px-3 py-2.5 ${className}`}>
      <dt className="mb-1 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        {label}
      </dt>
      <dd
        className={`text-sm leading-snug break-all ${mono ? "font-mono text-xs" : ""}`}
      >
        {value}
      </dd>
    </div>
  )
}

function ChunkDialog({
  chunk,
  onClose,
}: {
  chunk: ChunkItem | null
  onClose: () => void
}) {
  const included = chunk?.inclus === 1

  return (
    <Dialog open={!!chunk} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[88vh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden bg-card p-0 sm:max-w-3xl">
        {chunk && (
          <>
            <DialogHeader className="shrink-0 space-y-0 border-b bg-muted/30 px-6 py-5 pr-14 text-left">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Database className="size-5" />
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <DialogTitle
                    className="text-base leading-snug font-semibold break-all"
                    title={chunk.source ?? ""}
                  >
                    {basename(chunk.source)}
                  </DialogTitle>
                  <DialogDescription asChild>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">
                        Chunk n° {chunk.chunk_index ?? "?"}
                      </Badge>
                      <Badge variant={included ? "default" : "outline"}>
                        {included ? "Inclus dans le RAG" : "Exclu du RAG"}
                      </Badge>
                      {chunk.pages && (
                        <Badge variant="outline">Pages {chunk.pages}</Badge>
                      )}
                    </div>
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
              <section>
                <h3 className="mb-2 text-sm font-semibold">Informations</h3>
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <MetaField label="ID interne" value={String(chunk.id)} />
                  <MetaField label="Créé le" value={chunk.created_at} />
                  <MetaField
                    label="Embedding ID"
                    value={chunk.embedding_id}
                    className="sm:col-span-2"
                  />
                  <MetaField
                    label="Source"
                    value={chunk.source ?? "—"}
                    className="sm:col-span-2"
                  />
                  <MetaField label="Pages" value={chunk.pages ?? "—"} />
                  <MetaField label="Batch" value={chunk.batch ?? "—"} />
                </dl>
              </section>

              <section>
                <h3 className="mb-2 text-sm font-semibold">Contenu du chunk</h3>
                <div className="max-h-72 overflow-y-auto rounded-lg border bg-muted/40 p-4">
                  <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">
                    {chunk.document ?? "Aucun contenu"}
                  </p>
                </div>
              </section>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ── Pagination ────────────────────────────────────────────────────────────────

function PageButton({
  children,
  onClick,
  disabled,
  active,
  label,
}: {
  children: React.ReactNode
  onClick: () => void
  disabled?: boolean
  active?: boolean
  label: string
}) {
  return (
    <Button
      type="button"
      size="icon"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={`size-8 text-xs ${active ? BTN_PRIMARY : BTN_OUTLINE}`}
    >
      {children}
    </Button>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export const BDDVectorielle = () => {
  const [page, setPage] = useState(1)
  const pageSize = 20
  const [sourceFilter, setSourceFilter] = useState("")
  const [searchInput, setSearchInput] = useState("")
  const [activeSearch, setActiveSearch] = useState("")
  const [selectedChunk, setSelectedChunk] = useState<ChunkItem | null>(null)

  const statsQuery = useQuery<StatsResponse>({
    queryKey: ["chroma-stats"],
    queryFn: chromaApi.getStats,
    staleTime: 60_000,
  })

  const sourcesQuery = useQuery<SourceItem[]>({
    queryKey: ["chroma-sources"],
    queryFn: chromaApi.getSources,
    staleTime: 60_000,
  })

  const chunksQuery = useQuery<PaginatedChunks>({
    queryKey: ["chroma-chunks", page, pageSize, sourceFilter, activeSearch],
    queryFn: () =>
      chromaApi.getChunks({
        page,
        pageSize,
        source: sourceFilter,
        search: activeSearch,
      }),
    placeholderData: (prev) => prev,
  })

  const handleSearch = useCallback(() => {
    setPage(1)
    setActiveSearch(searchInput)
  }, [searchInput])

  const handleSourceChange = useCallback((val: string) => {
    setSourceFilter(val === ALL_SOURCES ? "" : val)
    setPage(1)
  }, [])

  const handleReset = () => {
    setSourceFilter("")
    setSearchInput("")
    setActiveSearch("")
    setPage(1)
  }

  const stats = statsQuery.data
  const chunks = chunksQuery.data

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto bg-background p-6 sm:p-8">
      {/* ── Titre ── */}
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Database className="size-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Base vectorielle
          </h1>
          <p className="text-sm text-muted-foreground">
            Visualisation des chunks RAG indexés dans ChromaDB
          </p>
        </div>
      </div>

      {/* ── Stats ── */}
      <section className="flex flex-wrap gap-3">
        {statsQuery.isLoading &&
          [1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 min-w-44 flex-1 rounded-xl" />
          ))}
        {statsQuery.isError && (
          <div
            role="alert"
            className="w-full rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            Impossible de charger les statistiques — vérifiez que l'API est
            accessible.
          </div>
        )}
        {stats && (
          <>
            <StatCard
              label="Chunks indexés"
              value={stats.total_chunks.toLocaleString("fr")}
            />
            <StatCard
              label="Sources (PDFs)"
              value={stats.total_sources.toLocaleString("fr")}
            />
            {stats.collections.map((c) => (
              <StatCard
                key={c.id}
                label={`Collection · ${c.name}`}
                value={c.total_embeddings.toLocaleString("fr")}
              />
            ))}
          </>
        )}
      </section>

      {/* ── Table + filtres ── */}
      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="flex min-w-60 flex-1 gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher dans le contenu…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className={`h-9 pl-9 ${INPUT}`}
              />
            </div>
            <Button
              type="button"
              className={`h-9 ${BTN_PRIMARY}`}
              onClick={handleSearch}
            >
              Rechercher
            </Button>
          </div>

          <Select
            value={sourceFilter === "" ? ALL_SOURCES : sourceFilter}
            onValueChange={handleSourceChange}
          >
            <SelectTrigger className={`h-9 w-56 ${INPUT}`}>
              <SelectValue placeholder="Toutes les sources" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SOURCES}>Toutes les sources</SelectItem>
              {(sourcesQuery.data ?? []).map((s) => (
                <SelectItem key={s.source} value={s.source}>
                  {basename(s.source)} ({s.chunk_count})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {(activeSearch || sourceFilter) && (
            <Button
              type="button"
              variant="outline"
              className={`h-9 ${BTN_OUTLINE}`}
              onClick={handleReset}
            >
              <X />
              Réinitialiser
            </Button>
          )}
        </div>

        {chunksQuery.isLoading && (
          <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
            <p className="text-sm">Chargement des chunks…</p>
          </div>
        )}

        {chunksQuery.isError && (
          <div
            role="alert"
            className="m-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm leading-relaxed text-destructive"
          >
            Erreur lors du chargement des données. Vérifiez que l'API FastAPI
            est démarrée et que{" "}
            <code className="font-mono text-xs">VITE_API_URL</code> est
            correctement configuré.
          </div>
        )}

        {!chunksQuery.isLoading &&
          !chunksQuery.isError &&
          chunks?.items.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <SearchX className="size-5" />
              </div>
              <p className="text-sm font-medium">Aucun chunk trouvé</p>
              <p className="text-sm text-muted-foreground">
                Modifiez les filtres pour élargir la recherche.
              </p>
            </div>
          )}

        {chunks && chunks.items.length > 0 && (
          <>
            <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                {chunks.total.toLocaleString("fr")} résultat
                {chunks.total > 1 ? "s" : ""}
                {chunksQuery.isFetching && (
                  <Loader2 className="size-3 animate-spin" />
                )}
              </span>
              <span>
                Page {chunks.page} / {chunks.total_pages}
              </span>
            </div>

            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-4">ID</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead className="text-center">Chunk n°</TableHead>
                  <TableHead className="hidden min-w-72 md:table-cell">
                    Aperçu
                  </TableHead>
                  <TableHead className="hidden lg:table-cell">Créé le</TableHead>
                  <TableHead className="text-center">RAG</TableHead>
                  <TableHead className="pr-4 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {chunks.items.map((chunk) => (
                  <TableRow key={chunk.id}>
                    <TableCell className="pl-4 font-mono text-xs text-muted-foreground">
                      {chunk.id}
                    </TableCell>
                    <TableCell
                      className="max-w-48 truncate font-medium"
                      title={chunk.source ?? ""}
                    >
                      {basename(chunk.source)}
                    </TableCell>
                    <TableCell className="text-center font-mono text-xs">
                      {chunk.chunk_index ?? (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="hidden max-w-sm text-xs leading-relaxed whitespace-normal text-muted-foreground md:table-cell">
                      {truncate(chunk.document)}
                    </TableCell>
                    <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                      {chunk.created_at.slice(0, 10)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={chunk.inclus === 1 ? "default" : "outline"}
                      >
                        {chunk.inclus === 1 ? "Inclus" : "Exclu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="pr-4 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className={BTN_OUTLINE}
                        onClick={() => setSelectedChunk(chunk)}
                      >
                        <Eye />
                        Afficher
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-1.5 border-t px-4 py-3">
              <PageButton
                label="Première page"
                disabled={chunks.page <= 1}
                onClick={() => setPage(1)}
              >
                <ChevronsLeft className="size-4" />
              </PageButton>
              <PageButton
                label="Page précédente"
                disabled={chunks.page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft className="size-4" />
              </PageButton>

              {buildPageWindow(chunks.page, chunks.total_pages).map((n) => (
                <PageButton
                  key={n}
                  label={`Page ${n}`}
                  active={n === chunks.page}
                  onClick={() => setPage(n)}
                >
                  {n}
                </PageButton>
              ))}

              <PageButton
                label="Page suivante"
                disabled={chunks.page >= chunks.total_pages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="size-4" />
              </PageButton>
              <PageButton
                label="Dernière page"
                disabled={chunks.page >= chunks.total_pages}
                onClick={() => setPage(chunks.total_pages)}
              >
                <ChevronsRight className="size-4" />
              </PageButton>
            </div>
          </>
        )}
      </Card>

      <ChunkDialog
        chunk={selectedChunk}
        onClose={() => setSelectedChunk(null)}
      />
    </div>
  )
}