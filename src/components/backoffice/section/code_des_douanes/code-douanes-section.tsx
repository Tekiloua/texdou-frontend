import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { TooltipProvider } from "@/components/ui/tooltip"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Scale, Database, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  CODE_DOUANES_QUERY_KEY,
  addArticleDouane,
  addChapitreDouane,
  addSectionDouane,
  addTitreDouane,
  deleteArticleDouane,
  deleteChapitreDouane,
  deleteSectionDouane,
  deleteTitreDouane,
  fetchCodeDouanes,
  getApiErrorMessage,
  fetchCodeIndexStatus,
  reindexCodeDouanesRequest,
  updateArticleDouane,
  updateChapitreDouane,
  updateSectionDouane,
  updateTitreDouane,
} from "@/api/code_douane" // ← adapter au chemin réel (dossier api/)
import { BTN_DESTRUCTIVE, BTN_OUTLINE } from "./form-styles"
import type {
  Article,
  ArticleFormValues,
  Chapitre,
  ChapitreFormValues,
  SectionDouane,
  SectionFormValues,
  DeleteTarget,
  Titre,
  TitreFormValues,
} from "./types/code-douane-types"
import { CodeDouanesListCard } from "./code-douanes-list-card"
import { TitreFormDialog } from "./titre-form-dialog"
import { ChapitreFormDialog } from "./chapitre-form-dialog"
import { ArticleFormDialog } from "./article-form-dialog"
import { SectionFormDialog } from "./section-form-dialog"

const NO_TITRES: Titre[] = []

// L'indexation Chroma d'un article créé/modifié se fait en tâche de fond côté
// serveur : après une modification, on rafraîchit la liste toutes les 3 s
// pendant 20 s pour que le badge "Non indexé" disparaisse tout seul.
const POLL_INTERVAL_MS = 3000
const POLL_DURATION_MS = 20000

/**
 * Code des douanes branché sur l'API (/code-douanes).
 * Hiérarchie : Titre > Chapitre > Article (> contenu).
 */
export const CodeDouanesSection = () => {
  const queryClient = useQueryClient()
  const [pollUntil, setPollUntil] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)
  const [codeIndexRunning, setCodeIndexRunning] = useState(false)
  const codeIndex = useQuery({
    queryKey: ["code-douanes-index-status"],
    queryFn: fetchCodeIndexStatus,
    refetchInterval: 5000,
  })
  async function reindexAllCode() {
    setCodeIndexRunning(true)
    setActionError(null)
    try {
      await reindexCodeDouanesRequest()
      setPollUntil(Date.now() + POLL_DURATION_MS)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CODE_DOUANES_QUERY_KEY }),
        queryClient.invalidateQueries({
          queryKey: ["code-douanes-index-status"],
        }),
      ])
    } catch (e) {
      setActionError(getApiErrorMessage(e))
    } finally {
      setCodeIndexRunning(false)
    }
  }

  const {
    data: titres = NO_TITRES,
    isLoading,
    isError,
    error: loadError,
  } = useQuery({
    queryKey: CODE_DOUANES_QUERY_KEY,
    queryFn: fetchCodeDouanes,
    refetchInterval: () => (Date.now() < pollUntil ? POLL_INTERVAL_MS : false),
  })

  // Dialogs
  const [titreDialog, setTitreDialog] = useState<{
    open: boolean
    titre?: Titre
  }>({ open: false })
  const [chapitreDialog, setChapitreDialog] = useState<{
    open: boolean
    chapitre?: Chapitre
    titreId?: number
  }>({ open: false })
  const [sectionDialog, setSectionDialog] = useState<{
    open: boolean
    section?: SectionDouane
    chapitreId?: number
  }>({ open: false })
  const [articleDialog, setArticleDialog] = useState<{
    open: boolean
    article?: Article
    chapitreId?: number
    sectionId?: number | null
  }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  // Exécute un appel API, puis rafraîchit la liste (ou affiche l'erreur).
  async function run(action: () => Promise<unknown>) {
    setActionError(null)
    try {
      await action()
      setPollUntil(Date.now() + POLL_DURATION_MS)
      await queryClient.invalidateQueries({ queryKey: CODE_DOUANES_QUERY_KEY })
    } catch (e) {
      setActionError(getApiErrorMessage(e))
    }
  }

  // ---------- Titres ----------

  function saveTitre(values: TitreFormValues) {
    const editing = titreDialog.titre
    return run(() =>
      editing ? updateTitreDouane(editing.id, values) : addTitreDouane(values)
    )
  }

  // ---------- Chapitres ----------
  // Le changement de titre d'un chapitre est géré par le serveur (titre_id).

  function saveChapitre(values: ChapitreFormValues) {
    const editing = chapitreDialog.chapitre
    return run(() =>
      editing
        ? updateChapitreDouane(editing.id, values)
        : addChapitreDouane(values)
    )
  }

  // ---------- Sections ----------
  function saveSection(values: SectionFormValues) {
    const editing = sectionDialog.section
    return run(() =>
      editing
        ? updateSectionDouane(editing.id, values)
        : addSectionDouane(values)
    )
  }

  // ---------- Articles ----------
  // Le changement de chapitre d'un article est géré par le serveur
  // (chapitre_id), qui ré-indexe aussi le vecteur de l'article.

  function saveArticle(values: ArticleFormValues) {
    const editing = articleDialog.article
    return run(() =>
      editing
        ? updateArticleDouane(editing.id, values)
        : addArticleDouane(values)
    )
  }

  // ---------- Suppression ----------

  async function confirmDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)
    await run(() => {
      if (target.type === "titre") return deleteTitreDouane(target.titreId)
      if (target.type === "chapitre")
        return deleteChapitreDouane(target.chapitreId)
      if (target.type === "section")
        return deleteSectionDouane(target.sectionId)
      return deleteArticleDouane(target.articleId)
    })
  }

  const deleteMessage =
    deleteTarget?.type === "titre"
      ? "Ce titre, ses chapitres et tous leurs articles (ainsi que leurs vecteurs indexés) seront supprimés."
      : deleteTarget?.type === "chapitre"
        ? "Ce chapitre et tous ses articles (ainsi que leurs vecteurs indexés) seront supprimés."
        : deleteTarget?.type === "section"
          ? "Cette section sera supprimée. Ses articles resteront dans le chapitre, sans section, et leurs vecteurs seront actualisés."
          : "Cet article (ainsi que son vecteur indexé) sera supprimé."

  return (
    <TooltipProvider delayDuration={150}>
      <div className="flex h-full w-full flex-col items-center bg-background p-6 sm:p-8">
        <div className="w-full">
          {/* En-tête */}
          <div className="mb-6 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Scale className="size-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Code des douanes
              </h1>
              <p className="text-sm text-muted-foreground">
                Gérez les titres, chapitres, sections facultatives et articles
                du Code des douanes
              </p>
            </div>
          </div>

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-start gap-3">
              <Database className="mt-1 size-5 text-primary" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">
                  Index vectoriel du Code des douanes
                </p>
                <p className="text-xs text-muted-foreground">
                  {codeIndex.data?.exists
                    ? `${codeIndex.data.collection} · ${codeIndex.data.chunks} chunks · ${codeIndex.data.articles} articles SQL`
                    : "Collection absente : la réindexation créera la collection du Code."}
                </p>
                <p className="text-xs text-muted-foreground">
                  Découpage par article, avec subdivision des articles longs.
                  Indépendant des textes Lexical.
                </p>
              </div>
            </div>
            <Button
              disabled={codeIndexRunning}
              onClick={reindexAllCode}
              className="cursor-pointer bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`size-4 ${codeIndexRunning ? "animate-spin" : ""}`}
              />
              {codeIndexRunning
                ? "Planification…"
                : "Réindexer les articles du Code"}
            </Button>
          </div>

          {actionError && (
            <p
              role="alert"
              className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {actionError}
            </p>
          )}

          {isLoading ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              Chargement du Code des douanes…
            </p>
          ) : isError ? (
            <p
              role="alert"
              className="py-16 text-center text-sm text-destructive"
            >
              Impossible de charger le Code des douanes :{" "}
              {getApiErrorMessage(loadError)}
            </p>
          ) : (
            <CodeDouanesListCard
              titres={titres}
              onAddTitre={() => setTitreDialog({ open: true })}
              onEditTitre={(t) => setTitreDialog({ open: true, titre: t })}
              onDeleteTitre={(t) =>
                setDeleteTarget({ type: "titre", titreId: t.id })
              }
              onAddChapitre={(titreId) =>
                setChapitreDialog({ open: true, titreId })
              }
              onEditChapitre={(c, titreId) =>
                setChapitreDialog({ open: true, chapitre: c, titreId })
              }
              onDeleteChapitre={(c) =>
                setDeleteTarget({ type: "chapitre", chapitreId: c.id })
              }
              onAddSection={(chapitreId) =>
                setSectionDialog({ open: true, chapitreId })
              }
              onEditSection={(section) =>
                setSectionDialog({
                  open: true,
                  section,
                  chapitreId: section.chapitre_id,
                })
              }
              onDeleteSection={(section) =>
                setDeleteTarget({ type: "section", sectionId: section.id })
              }
              onAddArticle={(chapitreId, sectionId) =>
                setArticleDialog({ open: true, chapitreId, sectionId })
              }
              onEditArticle={(a, chapitreId) =>
                setArticleDialog({ open: true, article: a, chapitreId })
              }
              onDeleteArticle={(a, chapitreId) =>
                setDeleteTarget({
                  type: "article",
                  chapitreId,
                  articleId: a.id,
                })
              }
            />
          )}
        </div>
      </div>

      <TitreFormDialog
        open={titreDialog.open}
        onOpenChange={(open) => setTitreDialog((s) => ({ ...s, open }))}
        titre={titreDialog.titre}
        onSubmit={saveTitre}
      />

      <ChapitreFormDialog
        open={chapitreDialog.open}
        onOpenChange={(open) => setChapitreDialog((s) => ({ ...s, open }))}
        titres={titres}
        chapitre={chapitreDialog.chapitre}
        titreId={chapitreDialog.titreId}
        onSubmit={saveChapitre}
      />

      <SectionFormDialog
        open={sectionDialog.open}
        onOpenChange={(open) => setSectionDialog((s) => ({ ...s, open }))}
        titres={titres}
        section={sectionDialog.section}
        chapitreId={sectionDialog.chapitreId}
        onSubmit={saveSection}
      />

      <ArticleFormDialog
        open={articleDialog.open}
        onOpenChange={(open) => setArticleDialog((s) => ({ ...s, open }))}
        titres={titres}
        article={articleDialog.article}
        chapitreId={articleDialog.chapitreId}
        sectionId={articleDialog.sectionId}
        onSubmit={saveArticle}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteMessage} Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={BTN_OUTLINE}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className={BTN_DESTRUCTIVE}
              onClick={confirmDelete}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )
}
