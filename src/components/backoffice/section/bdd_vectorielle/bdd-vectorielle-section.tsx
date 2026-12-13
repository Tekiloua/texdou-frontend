import { Fragment, useEffect, useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import api from "@/api/client"
import { ReindexSection } from "./reindex-section"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card } from "@/components/ui/card"
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import { ChevronDown, ChevronRight, Database, RotateCcw, Search } from "lucide-react"

type TexteIndex = {
  texte_id: number
  titre: string | null
  numero: string | null
  chunks: number
  indexed: boolean
  inclus: boolean
}
type TexteIndexPage = {
  items: TexteIndex[]
  total: number
  page: number
  page_size: number
  total_pages: number
  collection: string
  collection_exists: boolean
  sql_total: number
}
type LexicalChunk = {
  id: string
  document: string
  chunk_index: number
  metadata: Record<string, string | number | boolean>
}
type IndexationFilter = "tous" | "indexes" | "non_indexes"
type InclusionFilter = "tous" | "inclus" | "exclus"

/** Tronque à 64 caractères, sans perdre l'accès au titre complet. */
function shortenedTitle(value: string, max = 64) {
  return value.length > max ? `${value.slice(0, max).trimEnd()}…` : value
}

function ChunkDetails({ texteId }: { texteId: number }) {
  const query = useQuery<LexicalChunk[]>({
    queryKey: ["chroma-texte-chunks", texteId],
    queryFn: () => api.get(`/chroma/textes-indexes/${texteId}/chunks`).then((res) => res.data),
  })
  if (query.isLoading) return <p className="p-4 text-sm text-muted-foreground">Chargement des chunks…</p>
  if (query.isError) return <p role="alert" className="p-4 text-sm text-destructive">Impossible de charger les chunks.</p>
  if (!query.data?.length) return <p className="p-4 text-sm text-muted-foreground">Aucun chunk Lexical indexé.</p>
  return (
    <div className="space-y-3 bg-muted/30 p-4">
      {query.data.map((chunk) => (
        <div key={chunk.id} className="rounded-lg border border-border bg-card p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">Chunk {chunk.chunk_index}</Badge>
            <span className="font-mono text-xs text-muted-foreground break-all">{chunk.id}</span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{chunk.document}</p>
          <details className="mt-3 text-xs text-muted-foreground">
            <summary className="cursor-pointer text-primary hover:underline">Métadonnées</summary>
            <pre className="mt-2 max-h-48 overflow-auto rounded-md bg-muted p-3">{JSON.stringify(chunk.metadata, null, 2)}</pre>
          </details>
        </div>
      ))}
    </div>
  )
}

type IndexResponse = { texte_id: number; chunks_indexed: number; collection_recreated: boolean }
type TerminalStatus = "idle" | "running" | "done" | "error"
type TerminalLine = { type: "command" | "info" | "success" | "error"; message: string }

function describeIndexError(error: unknown): string {
  const e = error as { response?: { data?: { detail?: unknown } }; message?: string }
  const detail = e.response?.data?.detail
  if (typeof detail === "string") return detail
  if (detail != null) return JSON.stringify(detail)
  return e.message || "Échec de l’indexation du texte."
}

/** L'API ne diffuse pas de progression : les informations affichées avant la réponse
 * décrivent l'appel en cours, et non des étapes serveur prétendument terminées. */
function TexteIndexTerminalDialog({
  texte, onClose, onSuccess,
}: {
  texte: TexteIndex | null
  onClose: () => void
  onSuccess: () => Promise<void>
}) {
  const [status, setStatus] = useState<TerminalStatus>("idle")
  const [lines, setLines] = useState<TerminalLine[]>([])
  const [result, setResult] = useState<IndexResponse | null>(null)
  const open = texte !== null

  useEffect(() => {
    if (!open) {
      setStatus("idle")
      setLines([])
      setResult(null)
    }
  }, [open])

  async function start() {
    if (!texte || status === "running") return
    setStatus("running")
    setResult(null)
    setLines([
      { type: "command", message: `$ texdou index --texte-id=${texte.texte_id} --source=lexical` },
      { type: "info", message: "› Envoi de la demande d’indexation au serveur FastAPI…" },
      { type: "info", message: "› Attente : lecture Lexical, découpage en chunks et génération des embeddings côté serveur…" },
    ])
    try {
      const response = await api.post<IndexResponse>(`/chroma/textes-indexes/${texte.texte_id}/index`)
      const data = response.data
      setResult(data)
      setLines((current) => [
        ...current,
        ...(data.collection_recreated ? [{ type: "info" as const, message: "› La collection ChromaDB absente a été recréée." }] : []),
        { type: "success", message: `✔ Indexation confirmée : ${data.chunks_indexed} chunk(s) Lexical enregistré(s).` },
      ])
      setStatus("done")
      // Le succès de l'API doit rester visible même si le rafraîchissement échoue.
      try { await onSuccess() } catch { /* la requête a déjà réussi */ }
    } catch (error) {
      setLines((current) => [...current, { type: "error", message: `✖ ${describeIndexError(error)}` }])
      setStatus("error")
    }
  }

  const lineStyles: Record<TerminalLine["type"], string> = {
    command: "text-foreground",
    info: "text-muted-foreground",
    success: "text-primary font-semibold",
    error: "text-destructive font-semibold",
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!next && status !== "running") onClose() }}>
      <AlertDialogContent
        style={{ width: "min(56rem, calc(100vw - 2rem))", maxWidth: "none" }}
        className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0"
      >
        <AlertDialogHeader className="border-b px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><Database className="size-4" /></span>
            <div className="min-w-0">
              <AlertDialogTitle>{texte?.indexed ? "Réindexer le texte douanier" : "Indexer le texte douanier"}</AlertDialogTitle>
              <AlertDialogDescription className="mt-1 truncate" title={texte?.titre || ""}>
                {texte?.titre || `Texte ${texte?.texte_id ?? ""}`} {texte?.numero ? `— ${texte.numero}` : ""}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-5">
          <div className="rounded-md border bg-muted/30 px-3 py-3 text-sm text-muted-foreground">
            Seul le contenu de l’éditeur Lexical sera indexé. Les PDF et images associés ne seront pas vectorisés.
            {texte?.indexed && " Les anciens chunks de ce texte seront remplacés."}
          </div>
          <div className="overflow-hidden rounded-lg border" role="log" aria-live="polite" aria-label="Terminal d’indexation">
            <div className="flex items-center justify-between border-b bg-muted px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="flex gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-[#ff5f56]" />
                  <span className="size-2.5 rounded-full bg-[#ffbd2e]" />
                  <span className="size-2.5 rounded-full bg-[#27c93f]" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">indexation — texte {texte?.texte_id}</span>
              </div>
              {status === "running" && <span className="animate-pulse text-xs text-primary">Traitement en cours…</span>}
              {status === "done" && <span className="text-xs text-primary">Terminé</span>}
            </div>
            <div className="min-h-36 max-h-56 space-y-2 overflow-y-auto bg-card p-4 font-mono text-xs leading-relaxed">
              {status === "idle" && <p className="text-muted-foreground">Prêt à démarrer l'indexation du texte sélectionné.</p>}
              {lines.map((line, i) => <p key={i} className={`break-words whitespace-pre-wrap ${lineStyles[line.type]}`}>{line.message}</p>)}
              {status === "running" && <span className="inline-block h-3 w-1.5 animate-pulse bg-primary align-middle" aria-label="En attente du serveur" />}
            </div>
          </div>
          {result && <p className="text-sm text-primary" role="status">Indexation réussie : {result.chunks_indexed} chunk(s) Lexical.</p>}
        </div>
        <AlertDialogFooter className="border-t bg-muted/40 px-6 py-4 sm:justify-between">
          <p className="self-center text-xs text-muted-foreground">
            {status === "idle" ? "Confirmer l’indexation ?" : status === "running" ? "En attente de la réponse de FastAPI…" : status === "done" ? "Indexation terminée." : "La requête a échoué. Vous pouvez réessayer."}
          </p>
          <div className="flex gap-2">
            {status === "done" ? (
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={onClose}>Fermer</Button>
            ) : (
              <>
                <AlertDialogCancel disabled={status === "running"}>Fermer</AlertDialogCancel>
                <Button disabled={status === "running"} onClick={start} className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <Database className="size-4" /> {status === "error" ? "Réessayer" : texte?.indexed ? "Réindexer" : "Indexer"}
                </Button>
              </>
            )}
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export const BDDVectorielle = () => {
  const queryClient = useQueryClient()
  const [selectedIndexText, setSelectedIndexText] = useState<TexteIndex | null>(null)
  const [indexError, setIndexError] = useState<string | null>(null)
  const [initializing, setInitializing] = useState(false)
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [draftIndexation, setDraftIndexation] = useState<IndexationFilter>("tous")
  const [draftInclusion, setDraftInclusion] = useState<InclusionFilter>("tous")
  const [indexation, setIndexation] = useState<IndexationFilter>("tous")
  const [inclusion, setInclusion] = useState<InclusionFilter>("tous")
  const [expanded, setExpanded] = useState<number | null>(null)

  const applyFilters = () => {
    setPage(1)
    setExpanded(null)
    setSearch(searchInput.trim())
    setIndexation(draftIndexation)
    setInclusion(draftInclusion)
  }
  const resetFilters = () => {
    setSearchInput("")
    setDraftIndexation("tous")
    setDraftInclusion("tous")
    setSearch("")
    setIndexation("tous")
    setInclusion("tous")
    setExpanded(null)
    setPage(1)
  }
  const query = useQuery<TexteIndexPage>({
    queryKey: ["chroma-textes-indexes", page, search, indexation, inclusion],
    queryFn: () => api.get("/chroma/textes-indexes", {
      params: { page, page_size: 20, search, indexation, inclusion },
    }).then((r) => r.data),
  })

  async function initializeEmpty() {
    setInitializing(true)
    setIndexError(null)
    try {
      await api.post("/chroma/initialiser-textes")
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["chroma-textes-indexes"] }),
        queryClient.invalidateQueries({ queryKey: ["rag-reindex-status"] }),
      ])
    } catch (e) {
      const err = e as {response?: {data?: {detail?: string}}}
      setIndexError(err.response?.data?.detail || "Impossible d'initialiser la collection")
    } finally { setInitializing(false) }
  }

  async function refreshAfterIndex() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["chroma-textes-indexes"] }),
      queryClient.invalidateQueries({ queryKey: ["rag-reindex-status"] }),
      queryClient.invalidateQueries({ queryKey: ["chroma-texte-chunks"] }),
    ])
  }

  return (
    <div className="flex h-full min-w-0 flex-col gap-5 overflow-y-auto bg-background p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Database className="size-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold">Base de données vectorielle</h1>
          <p className="text-sm text-muted-foreground">Indexation par texte douanier — contenu Lexical uniquement.</p>
        </div>
      </div>
      <ReindexSection />
      {indexError && <p role="alert" className="rounded-md border border-destructive/40 p-3 text-sm text-destructive">{indexError}</p>}
      {query.data && !query.data.collection_exists && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
          <span>{query.data.sql_total === 0
            ? "Aucun texte : initialise une collection vide avant la première création."
            : "Collection absente : indexe individuellement les textes souhaités. Les autres resteront non indexés."}</span>
          {query.data.sql_total === 0 && <Button disabled={initializing} onClick={initializeEmpty}>
            <Database className="size-4" /> {initializing ? "Initialisation…" : "Initialiser la collection vide"}
          </Button>}
        </div>
      )}
      <Card className="min-w-0 gap-0 overflow-hidden py-0">
        <form className="flex flex-wrap items-end gap-3 border-b p-4" onSubmit={(event) => { event.preventDefault(); applyFilters() }}>
          <label className="flex min-w-[220px] flex-1 flex-col gap-1.5 text-sm font-medium">
            Rechercher
            <Input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Titre ou numéro du texte…" className="bg-background" />
          </label>
          <label className="flex min-w-[165px] flex-col gap-1.5 text-sm font-medium">
            Indexation
            <Select value={draftIndexation} onValueChange={(value) => setDraftIndexation(value as IndexationFilter)}>
              <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Tous les textes</SelectItem>
                <SelectItem value="indexes">Indexés</SelectItem>
                <SelectItem value="non_indexes">Non indexés</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="flex min-w-[165px] flex-col gap-1.5 text-sm font-medium">
            Inclusion RAG
            <Select value={draftInclusion} onValueChange={(value) => setDraftInclusion(value as InclusionFilter)}>
              <SelectTrigger className="w-full bg-background"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="tous">Toutes les inclusions</SelectItem>
                <SelectItem value="inclus">Inclus dans le RAG</SelectItem>
                <SelectItem value="exclus">Exclus du RAG</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <Button type="submit" className="bg-primary text-primary-foreground hover:bg-primary/90">
            <Search className="size-4" /> Appliquer
          </Button>
          <Button type="button" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={resetFilters}>
            <RotateCcw className="size-4" /> Réinitialiser
          </Button>
        </form>
        {query.isLoading && <p className="p-6 text-sm text-muted-foreground">Chargement des textes…</p>}
        {query.isError && <p role="alert" className="p-6 text-sm text-destructive">Erreur de consultation de ChromaDB.</p>}
        {query.data && <>
          <div className="border-b bg-muted/40 px-4 py-2 text-xs text-muted-foreground">
            {query.data.total} texte(s) correspondant aux filtres · Collection active : <span className="break-all font-mono">{query.data.collection}</span>
          </div>
          <div className="w-full overflow-x-auto">
            <Table className="min-w-[730px]">
              <TableHeader className="bg-muted/60"><TableRow>
                <TableHead className="w-14" />
                <TableHead className="min-w-[250px]">Texte douanier</TableHead>
                <TableHead className="w-36">Numéro</TableHead>
                <TableHead className="w-24 text-right">Chunks</TableHead>
                <TableHead className="w-32">Indexation</TableHead>
                <TableHead className="w-32">Inclusion RAG</TableHead>
                <TableHead className="w-36">Action</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {query.data.items.map((item) => {
                  const isOpen = expanded === item.texte_id
                  const title = item.titre || `Texte ${item.texte_id}`
                  return (
                    <Fragment key={item.texte_id}>
                      <TableRow className="transition-colors hover:bg-muted/40">
                        <TableCell>
                          <Button size="icon" className="size-8 bg-primary text-primary-foreground hover:bg-primary/90"
                            aria-label={`${isOpen ? "Masquer" : "Afficher"} les chunks du texte ${item.texte_id}`}
                            aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.texte_id)}>
                            {isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                          </Button>
                        </TableCell>
                        <TableCell className="font-medium">
                          <span className="block max-w-[440px]" title={title}>{shortenedTitle(title)}</span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{item.numero || "—"}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{item.chunks}</TableCell>
                        <TableCell><Badge variant={item.indexed ? "default" : "secondary"}>{item.indexed ? "Indexé" : "Non indexé"}</Badge></TableCell>
                        <TableCell>{item.indexed ? <Badge variant={item.inclus ? "default" : "outline"}>{item.inclus ? "Inclus" : "Exclu"}</Badge> : <span className="text-xs text-muted-foreground">—</span>}</TableCell>
                        <TableCell><Button size="sm" variant="default" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => setSelectedIndexText(item)}>
                          <Database className="size-3.5" />
                          {item.indexed ? "Réindexer" : "Indexer"}
                        </Button></TableCell>
                      </TableRow>
                      {isOpen && <TableRow className="hover:bg-transparent"><TableCell colSpan={7} className="p-0"><ChunkDetails texteId={item.texte_id} /></TableCell></TableRow>}
                    </Fragment>
                  )
                })}
                {query.data.items.length === 0 && <TableRow><TableCell colSpan={7} className="py-12 text-center text-muted-foreground">Aucun texte ne correspond à ces filtres.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3 text-sm">
            <span className="text-muted-foreground">Page {query.data.page} sur {query.data.total_pages}</span>
            <div className="flex gap-2">
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" disabled={page <= 1} onClick={() => { setExpanded(null); setPage((p) => Math.max(1, p - 1)) }}>Précédent</Button>
              <Button className="bg-primary text-primary-foreground hover:bg-primary/90" disabled={page >= query.data.total_pages} onClick={() => { setExpanded(null); setPage((p) => p + 1) }}>Suivant</Button>
            </div>
          </div>
        </>}
      </Card>
      <TexteIndexTerminalDialog
        texte={selectedIndexText}
        onClose={() => setSelectedIndexText(null)}
        onSuccess={refreshAfterIndex}
      />
    </div>
  )
}
