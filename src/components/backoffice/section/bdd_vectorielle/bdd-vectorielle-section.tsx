import { useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import api from "@/api/client"
import { ReindexSection } from "./reindex-section"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import {
  Database,
  FileText,
  Layers,
  Search,
  RefreshCw,
  Trash2,
  Copy,
  Check,
  Loader2,
} from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"

type Chunk = {
  id: string
  document: string
  metadata?: { chunk_index?: number | string }
}

function DocumentChunks({ id }: { id: string }) {
  const [copied, setCopied] = useState<string | null>(null)
  const [copyError, setCopyError] = useState(false)
  const chunks = useQuery<Chunk[]>({
    queryKey: ["chroma-autonomous", "chunks", id],
    queryFn: ({ signal }) =>
      api
        .get(`/chroma/textes-indexes/${encodeURIComponent(id)}/chunks`, {
          signal,
        })
        .then((r) => r.data),
    staleTime: 60_000,
  })
  if (chunks.isLoading)
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
      >
        <Loader2 className="size-4 animate-spin" /> Chargement des chunks…
      </div>
    )
  if (chunks.isError)
    return (
      <div className="flex items-center gap-2 py-3">
        <p className="text-sm text-destructive">
          Impossible de charger les chunks.
        </p>
        <Button
          size="sm"
          onClick={() => chunks.refetch()}
          className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
        >
          Réessayer
        </Button>
      </div>
    )
  const rows = [...(chunks.data ?? [])].sort(
    (a, b) =>
      Number(a.metadata?.chunk_index ?? 0) -
      Number(b.metadata?.chunk_index ?? 0)
  )
  if (!rows.length)
    return (
      <p className="py-3 text-sm text-muted-foreground">
        Aucun chunk disponible.
      </p>
    )
  return (
    <div className="space-y-3">
      {copyError && (
        <p role="alert" className="text-sm text-destructive">
          Impossible de copier le contenu.
        </p>
      )}
      {rows.map((chunk, i) => (
        <div
          key={chunk.id}
          className="overflow-hidden rounded-md border bg-card"
        >
          <div className="flex items-center justify-between gap-2 border-b bg-muted/60 px-3 py-2">
            <span className="flex items-center gap-2 text-xs font-semibold">
              <FileText className="size-4 text-primary" /> Chunk {i + 1}{" "}
              <Badge variant="secondary">
                {i + 1} / {rows.length}
              </Badge>
            </span>
            <Button
              size="sm"

              className="h-8 cursor-pointer bg-primary text-muted-foreground text-primary-foreground shadow-sm hover:bg-primary/90 hover:text-foreground disabled:cursor-not-allowed"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(chunk.document)
                  setCopied(chunk.id)
                  setCopyError(false)
                } catch {
                  setCopied(null)
                  setCopyError(true)
                }
              }}
            >
              {copied === chunk.id ? (
                <Check className="size-4" />
              ) : (
                <Copy className="size-4" />
              )}
              {copied === chunk.id ? "Copié" : "Copier"}
            </Button>
          </div>
          <p className="px-4 py-3 text-sm leading-relaxed [overflow-wrap:anywhere] break-words whitespace-pre-wrap">
            {chunk.document}
          </p>
        </div>
      ))}
    </div>
  )
}

type Doc = {
  document_id: string
  titre: string
  chunks: number
  origin_text_id?: string | null
}
type SqlDoc = { id: string; titre: string }
type Row = { key: string; titre: string; sqlId?: string; doc?: Doc }
export const BDDVectorielle = () => {
  const [searchInput, setSearchInput] = useState("")
  const [appliedSearch, setAppliedSearch] = useState("")
  const [filter, setFilter] = useState<"all" | "indexed" | "not">("all")
  const [indexing, setIndexing] = useState<string | null>(null)
  const [actionError, setActionError] = useState("")
  const [selected, setSelected] = useState<Doc | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [expanded, setExpanded] = useState<string | null>(null)
  const qc = useQueryClient()
  const query = useQuery<{ items: Doc[] }>({
    queryKey: ["chroma-autonomous"],
    queryFn: () => api.get("/chroma/textes-indexes").then((r) => r.data),
  })
  const catalogue = useQuery<SqlDoc[]>({
    queryKey: ["chroma-catalogue"],
    queryFn: () => api.get("/chroma/textes-catalogue").then((r) => r.data),
  })
  const docs = query.data?.items ?? []
  const sql = catalogue.data ?? []
  const sqlIds = new Set(sql.map((t) => String(t.id)))
  const byOrigin = new Map<string, Doc[]>()
  for (const d of docs) {
    if (d.origin_text_id != null) {
      const key = String(d.origin_text_id)
      byOrigin.set(key, [...(byOrigin.get(key) ?? []), d])
    }
  }
  const rows: Row[] = sql.flatMap((t) => {
    const matches = byOrigin.get(String(t.id)) ?? []
    return matches.length
      ? matches.map((d) => ({
          key: `vector:${d.document_id}`,
          titre: t.titre,
          sqlId: t.id,
          doc: d,
        }))
      : [{ key: `sql:${t.id}`, titre: t.titre, sqlId: t.id }]
  })
  const orphans: Row[] = docs
    .filter((d) => !sqlIds.has(String(d.origin_text_id)))
    .map((d) => ({ key: `vector:${d.document_id}`, titre: d.titre, doc: d }))
  const ready = catalogue.isSuccess && query.isSuccess
  const matchesSearch = (r: Row) =>
    r.titre.toLowerCase().includes(appliedSearch.trim().toLowerCase())
  const visible = rows.filter(
    (r) =>
      matchesSearch(r) &&
      (filter === "all" || (filter === "indexed" ? !!r.doc : !r.doc))
  )
  const indexedCount = sql.filter((t) => byOrigin.has(String(t.id))).length
  const reindex = useQuery<{
    latest_job?: { status?: string }
    active_collection?: string
  }>({ queryKey: ["rag-reindex-status"], enabled: false })
  const running = reindex.data?.latest_job?.status === "running"
  useEffect(() => {
    if (!running) void qc.invalidateQueries({ queryKey: ["chroma-autonomous"] })
  }, [running, reindex.data?.active_collection, qc])
  async function index(id: string) {
    if (busy || indexing || running) return
    setIndexing(id)
    setActionError("")
    try {
      await api.post(`/chroma/textes-indexes/${encodeURIComponent(id)}/index`)
      await qc.invalidateQueries({ queryKey: ["chroma-autonomous"] })
      await qc.invalidateQueries({ queryKey: ["rag-reindex-status"] })
      await qc.invalidateQueries({ queryKey: ["textes-inclusion"] })
    } catch (e) {
      setActionError(
        String(
          (e as { response?: { data?: { detail?: string } } }).response?.data
            ?.detail || e
        )
      )
    } finally {
      setIndexing(null)
    }
  }
  async function remove() {
    if (!selected || busy || indexing || running) return
    setBusy(true)
    setError("")
    try {
      await api.delete(
        `/chroma/textes-indexes/${encodeURIComponent(selected.document_id)}`
      )
      qc.removeQueries({
        queryKey: ["chroma-autonomous", "chunks", selected.document_id],
      })
      setSelected(null)
      setExpanded(null)
      await qc.invalidateQueries({ queryKey: ["chroma-autonomous"] })
      await qc.invalidateQueries({ queryKey: ["rag-reindex-status"] })
      await qc.invalidateQueries({ queryKey: ["textes-inclusion"] })
    } catch (e) {
      setError(
        String(
          (e as { response?: { data?: { detail?: string } } }).response?.data
            ?.detail || e
        )
      )
    } finally {
      setBusy(false)
    }
  }
  function renderRow(r: Row) {
    const d = r.doc
    return (
      <AccordionItem
        key={r.key}
        value={r.key}
        className="min-w-0 rounded-lg border-2 border-primary/30 bg-card shadow-sm not-last:border-b-2"
      >
        <div className="flex flex-wrap items-center gap-2 rounded-t-md bg-primary/10 px-3 py-2">
          <div className="min-w-0 flex-1">
            <AccordionTrigger className="items-center gap-3 px-1 py-2 hover:no-underline [&_[data-slot=accordion-trigger-icon]]:order-first [&_[data-slot=accordion-trigger-icon]]:!ml-0 [&_[data-slot=accordion-trigger-icon]]:text-primary">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Layers className="size-4" />
              </span>
              <span className="min-w-0 flex-1 text-left text-sm font-bold break-words whitespace-normal">
                {r.titre || "Sans titre"}
              </span>
              <Badge variant={d ? "default" : "secondary"} className="shrink-0">
                {d ? `${d.chunks} chunks` : "Non indexé"}
              </Badge>
            </AccordionTrigger>
          </div>
          {d ? (
            <Button
              variant="outline"
              size="sm"
              disabled={busy || !!indexing || running}
              className="text-destructive"
              onClick={() => {
                setError("")
                setSelected(d)
              }}
            >
              <Trash2 className="size-4" /> Désindexer
            </Button>
          ) : (
            <Button
              size="sm"
              disabled={busy || !!indexing || running}
              onClick={() => r.sqlId && void index(r.sqlId)}
              className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              {indexing === r.sqlId ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Database className="size-4" />
              )}
              {indexing === r.sqlId ? "Indexation…" : "Indexer"}
            </Button>
          )}
        </div>
        <AccordionContent className="!h-auto border-t border-primary/20 bg-muted/20 p-3">
          {expanded === r.key &&
            (d ? (
              <DocumentChunks id={d.document_id} />
            ) : (
              <p className="py-4 text-sm text-muted-foreground">
                Ce texte n’est pas encore indexé.
              </p>
            ))}
        </AccordionContent>
      </AccordionItem>
    )
  }
  return (
    <div className="space-y-4">
      <ReindexSection />
      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Database className="size-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Base vectorielle
              </h2>
              <p className="text-xs text-muted-foreground">
                Gestion de l’indexation des textes douaniers
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">{sql.length} textes</Badge>
            <Badge variant="outline">
              {docs.reduce((n, d) => n + d.chunks, 0)} chunks
            </Badge>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <form
            id="bdd-vectorielle-search-form"
            role="search"
            className="flex w-full max-w-xl min-w-0 flex-1 items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              setAppliedSearch(searchInput)
              setExpanded(null)
            }}
          >
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Rechercher un texte par titre"
                className="h-9 pl-9"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Rechercher par titre…"
              />
            </div>
          </form>
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              form="bdd-vectorielle-search-form"

              className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              <Search className="size-4" /> Rechercher
            </Button>
            <Button
              onClick={() => {
                void catalogue.refetch()
                void qc.invalidateQueries({ queryKey: ["chroma-autonomous"] })
              }}
              className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={query.isFetching ? "size-4 animate-spin" : "size-4"}
              />{" "}
              Actualiser
            </Button>
            <Button
              onClick={async () => {
                try {
                  await api.post("/chroma/adapter-metadonnees")
                  await qc.invalidateQueries({
                    queryKey: ["chroma-autonomous"],
                  })
                } catch (e) {
                  window.alert(String(e))
                }
              }}
              className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              Adapter les anciennes métadonnées
            </Button>
          </div>
        </div>
        <CardContent className="min-w-0 space-y-4 bg-muted/30 p-4">
          {actionError && (
            <p role="alert" className="text-sm text-destructive">
              {actionError}
            </p>
          )}
          {(query.isError || catalogue.isError) && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
            >
              Impossible de charger les deux bases. Aucun état d’indexation ne
              peut être confirmé.
              <Button
                size="sm"

                onClick={() => {
                  void query.refetch()
                  void catalogue.refetch()
                }}
                className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
              >
                Réessayer
              </Button>
            </div>
          )}
          {(query.isLoading || catalogue.isLoading) && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
            >
              <Loader2 className="size-4 animate-spin" /> Chargement…
            </div>
          )}
          {ready && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ["Textes douaniers", sql.length],
                  ["Indexés", indexedCount],
                  ["Non indexés", sql.length - indexedCount],
                ].map(([label, count]) => (
                  <Card key={label} className="gap-1 p-3">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-xl font-semibold">{count}</p>
                  </Card>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["all", "Tous"],
                    ["indexed", "Indexés"],
                    ["not", "Non indexés"],
                  ] as const
                ).map(([value, label]) => (
                  <Button
                    key={value}
                    size="sm"
                    className={
                      filter === value
                        ? "cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90"
                        : "cursor-pointer border border-primary/35 bg-primary/15 text-primary hover:bg-primary/25"
                    }
                    onClick={() => {
                      setFilter(value)
                      setExpanded(null)
                    }}
                  >
                    {label}
                  </Button>
                ))}
              </div>
              <Accordion
                type="single"
                collapsible
                value={expanded ?? ""}
                onValueChange={(v) => setExpanded(v || null)}
                className="gap-3 [&_[data-slot=accordion-content]>div]:!h-auto"
              >
                <h3 className="font-semibold">Textes douaniers</h3>
                {visible.map(renderRow)}
                {!visible.length && (
                  <p className="py-4 text-sm text-muted-foreground">
                    Aucun texte correspondant.
                  </p>
                )}
                <div className="mt-4 border-t pt-4">
                  <h3 className="font-semibold">
                    Textes uniquement dans ChromaDB
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Copies autonomes sans texte d’origine retrouvé.
                  </p>
                </div>
                {orphans.filter(matchesSearch).map(renderRow)}
                {!orphans.filter(matchesSearch).length && (
                  <p className="text-sm text-muted-foreground">
                    Aucun document autonome correspondant.
                  </p>
                )}
              </Accordion>
            </>
          )}
        </CardContent>
      </Card>
      <AlertDialog
        open={!!selected}
        onOpenChange={(v) => {
          if (!v && !busy) setSelected(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Désindexer ce document ?</AlertDialogTitle>
            <AlertDialogDescription>
              {selected?.titre} — tous ses chunks seront supprimés de ChromaDB.
              PostgreSQL restera inchangé.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p className="text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Annuler</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={remove}>
              {busy ? "Suppression…" : "Désindexer"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
