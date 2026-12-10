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
import { Scale } from "lucide-react"
import {
  CODE_DOUANES_QUERY_KEY,
  addArticleDouane,
  addChapitreDouane,
  addTitreDouane,
  deleteArticleDouane,
  deleteChapitreDouane,
  deleteTitreDouane,
  fetchCodeDouanes,
  getApiErrorMessage,
  updateArticleDouane,
  updateChapitreDouane,
  updateTitreDouane,
} from "@/api/code_douane" // ← adapter au chemin réel (dossier api/)
import { BTN_DESTRUCTIVE, BTN_OUTLINE } from "./form-styles"
import type {
  Article,
  ArticleFormValues,
  Chapitre,
  ChapitreFormValues,
  DeleteTarget,
  Titre,
  TitreFormValues,
} from "./types/code-douane-types"
import { CodeDouanesListCard } from "./code-douanes-list-card"
import { TitreFormDialog } from "./titre-form-dialog"
import { ChapitreFormDialog } from "./chapitre-form-dialog"
import { ArticleFormDialog } from "./article-form-dialog"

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
  const [titreDialog, setTitreDialog] = useState<{ open: boolean; titre?: Titre }>({ open: false })
  const [chapitreDialog, setChapitreDialog] = useState<{
    open: boolean
    chapitre?: Chapitre
    titreId?: number
  }>({ open: false })
  const [articleDialog, setArticleDialog] = useState<{
    open: boolean
    article?: Article
    chapitreId?: number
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
      editing ? updateChapitreDouane(editing.id, values) : addChapitreDouane(values)
    )
  }

  // ---------- Articles ----------
  // Le changement de chapitre d'un article est géré par le serveur
  // (chapitre_id), qui ré-indexe aussi le vecteur de l'article.

  function saveArticle(values: ArticleFormValues) {
    const editing = articleDialog.article
    return run(() =>
      editing ? updateArticleDouane(editing.id, values) : addArticleDouane(values)
    )
  }

  // ---------- Suppression ----------

  async function confirmDelete() {
    if (!deleteTarget) return
    const target = deleteTarget
    setDeleteTarget(null)
    await run(() => {
      if (target.type === "titre") return deleteTitreDouane(target.titreId)
      if (target.type === "chapitre") return deleteChapitreDouane(target.chapitreId)
      return deleteArticleDouane(target.articleId)
    })
  }

  const deleteMessage =
    deleteTarget?.type === "titre"
      ? "Ce titre, ses chapitres et tous leurs articles (ainsi que leurs vecteurs indexés) seront supprimés."
      : deleteTarget?.type === "chapitre"
        ? "Ce chapitre et tous ses articles (ainsi que leurs vecteurs indexés) seront supprimés."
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
                Gérez les titres, les chapitres et les articles du Code des douanes
              </p>
            </div>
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
            <p role="alert" className="py-16 text-center text-sm text-destructive">
              Impossible de charger le Code des douanes : {getApiErrorMessage(loadError)}
            </p>
          ) : (
            <CodeDouanesListCard
              titres={titres}
              onAddTitre={() => setTitreDialog({ open: true })}
              onEditTitre={(t) => setTitreDialog({ open: true, titre: t })}
              onDeleteTitre={(t) => setDeleteTarget({ type: "titre", titreId: t.id })}
              onAddChapitre={(titreId) => setChapitreDialog({ open: true, titreId })}
              onEditChapitre={(c, titreId) =>
                setChapitreDialog({ open: true, chapitre: c, titreId })
              }
              onDeleteChapitre={(c) => setDeleteTarget({ type: "chapitre", chapitreId: c.id })}
              onAddArticle={(chapitreId) => setArticleDialog({ open: true, chapitreId })}
              onEditArticle={(a, chapitreId) =>
                setArticleDialog({ open: true, article: a, chapitreId })
              }
              onDeleteArticle={(a, chapitreId) =>
                setDeleteTarget({ type: "article", chapitreId, articleId: a.id })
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

      <ArticleFormDialog
        open={articleDialog.open}
        onOpenChange={(open) => setArticleDialog((s) => ({ ...s, open }))}
        titres={titres}
        article={articleDialog.article}
        chapitreId={articleDialog.chapitreId}
        onSubmit={saveArticle}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteMessage} Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={BTN_OUTLINE}>Annuler</AlertDialogCancel>
            <AlertDialogAction className={BTN_DESTRUCTIVE} onClick={confirmDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </TooltipProvider>
  )
}