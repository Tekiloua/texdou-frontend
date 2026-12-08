import { useRef, useState } from "react"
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
import { BTN_DESTRUCTIVE, BTN_OUTLINE } from "./form-styles"
import {
  INITIAL_TITRES,
  type Article,
  type ArticleFormValues,
  type Chapitre,
  type ChapitreFormValues,
  type DeleteTarget,
  type Titre,
  type TitreFormValues,
} from "./types/code-douane-types"
import { CodeDouanesListCard } from "./code-douanes-list-card"
import { TitreFormDialog } from "./titre-form-dialog"
import { ChapitreFormDialog } from "./chapitre-form-dialog"
import { ArticleFormDialog } from "./article-form-dialog"

/**
 * Prototype : les données sont en mémoire (useState).
 * Hiérarchie : Titre > Chapitre > Article (> contenu).
 * Pour brancher le backend, remplacer les handlers par des appels API
 * + invalidateQueries (comme dans categorie-section).
 */
export const CodeDouanesSection = () => {
  const [titres, setTitres] = useState<Titre[]>(INITIAL_TITRES)
  const nextId = useRef(100)

  // Dialogs
  const [titreDialog, setTitreDialog] = useState<{ open: boolean; titre?: Titre }>({ open: false })
  const [chapitreDialog, setChapitreDialog] = useState<{
    open: boolean
    chapitre?: Chapitre
    titreId?: number
    /** Titre d'origine lors d'une modification (le chapitre peut changer de titre) */
    originTitreId?: number
  }>({ open: false })
  const [articleDialog, setArticleDialog] = useState<{
    open: boolean
    article?: Article
    chapitreId?: number
    /** Chapitre d'origine lors d'une modification (l'article peut changer de chapitre) */
    originChapitreId?: number
  }>({ open: false })
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)

  // Applique une transformation à chaque chapitre, tous titres confondus
  function mapChapitres(fn: (c: Chapitre) => Chapitre) {
    setTitres((prev) => prev.map((t) => ({ ...t, chapitres: t.chapitres.map(fn) })))
  }

  // ---------- Titres ----------

  function saveTitre(values: TitreFormValues) {
    const editing = titreDialog.titre
    if (editing) {
      setTitres((prev) => prev.map((t) => (t.id === editing.id ? { ...t, ...values } : t)))
    } else {
      const id = nextId.current++
      setTitres((prev) => [...prev, { id, ...values, chapitres: [] }])
    }
  }

  // ---------- Chapitres ----------

  function saveChapitre(values: ChapitreFormValues) {
    const { titre_id, ...fields } = values
    const editing = chapitreDialog.chapitre
    const origin = chapitreDialog.originTitreId

    if (!editing) {
      const id = nextId.current++
      setTitres((prev) =>
        prev.map((t) =>
          t.id === titre_id
            ? { ...t, chapitres: [...t.chapitres, { id, ...fields, articles: [] }] }
            : t
        )
      )
      return
    }

    // Modification (éventuellement avec changement de titre)
    setTitres((prev) =>
      prev.map((t) => {
        if (t.id === titre_id) {
          return origin === titre_id
            ? { ...t, chapitres: t.chapitres.map((c) => (c.id === editing.id ? { ...c, ...fields } : c)) }
            : { ...t, chapitres: [...t.chapitres, { ...editing, ...fields }] }
        }
        if (t.id === origin) {
          return { ...t, chapitres: t.chapitres.filter((c) => c.id !== editing.id) }
        }
        return t
      })
    )
  }

  // ---------- Articles ----------

  function saveArticle(values: ArticleFormValues) {
    const { chapitre_id, ...fields } = values
    const editing = articleDialog.article
    const origin = articleDialog.originChapitreId

    if (!editing) {
      const id = nextId.current++
      mapChapitres((c) =>
        c.id === chapitre_id ? { ...c, articles: [...c.articles, { id, ...fields }] } : c
      )
      return
    }

    // Modification (éventuellement avec changement de chapitre)
    if (origin === chapitre_id) {
      mapChapitres((c) =>
        c.id === chapitre_id
          ? { ...c, articles: c.articles.map((a) => (a.id === editing.id ? { ...a, ...fields } : a)) }
          : c
      )
      return
    }
    mapChapitres((c) => {
      if (c.id === origin) return { ...c, articles: c.articles.filter((a) => a.id !== editing.id) }
      if (c.id === chapitre_id) return { ...c, articles: [...c.articles, { ...editing, ...fields }] }
      return c
    })
  }

  // ---------- Suppression ----------

  function confirmDelete() {
    if (!deleteTarget) return
    if (deleteTarget.type === "titre") {
      setTitres((prev) => prev.filter((t) => t.id !== deleteTarget.titreId))
    } else if (deleteTarget.type === "chapitre") {
      setTitres((prev) =>
        prev.map((t) => ({
          ...t,
          chapitres: t.chapitres.filter((c) => c.id !== deleteTarget.chapitreId),
        }))
      )
    } else {
      mapChapitres((c) =>
        c.id === deleteTarget.chapitreId
          ? { ...c, articles: c.articles.filter((a) => a.id !== deleteTarget.articleId) }
          : c
      )
    }
    setDeleteTarget(null)
  }

  const deleteMessage =
    deleteTarget?.type === "titre"
      ? "Ce titre, ses chapitres et tous leurs articles seront supprimés."
      : deleteTarget?.type === "chapitre"
        ? "Ce chapitre et tous ses articles seront supprimés."
        : "Cet article sera supprimé."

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

          <CodeDouanesListCard
            titres={titres}
            onAddTitre={() => setTitreDialog({ open: true })}
            onEditTitre={(t) => setTitreDialog({ open: true, titre: t })}
            onDeleteTitre={(t) => setDeleteTarget({ type: "titre", titreId: t.id })}
            onAddChapitre={(titreId) => setChapitreDialog({ open: true, titreId })}
            onEditChapitre={(c, titreId) =>
              setChapitreDialog({ open: true, chapitre: c, titreId, originTitreId: titreId })
            }
            onDeleteChapitre={(c) => setDeleteTarget({ type: "chapitre", chapitreId: c.id })}
            onAddArticle={(chapitreId) => setArticleDialog({ open: true, chapitreId })}
            onEditArticle={(a, chapitreId) =>
              setArticleDialog({ open: true, article: a, chapitreId, originChapitreId: chapitreId })
            }
            onDeleteArticle={(a, chapitreId) =>
              setDeleteTarget({ type: "article", chapitreId, articleId: a.id })
            }
          />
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