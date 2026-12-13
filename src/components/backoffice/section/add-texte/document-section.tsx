import { useCallback, useEffect, useRef, useState } from "react"
import { useParams } from "react-router"
import { FileText, AlertTriangle, Unlink, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import { SectionCard } from "./helper/ui-helpers"
import {
  LexicalDocEditor,
  type LexicalDocEditorHandle,
} from "./editor/lexical-doc-editor"
import { UploadDocument } from "./editor/upload-document"
import {
  useDocumentAnalysis,
} from "./editor/useDocumentAnalysis"
import { AnalysisConsole } from "./editor/analysis-console"
import { useAddTexteStore } from "./store/useAddTexteStore"
import {
  fetchTexteDocumentsAsFiles, fetchMissingTexteDocuments, unlinkMissingTexteDocument,
  type MissingTexteDocument,
} from "@/api/api"

interface DocumentSectionProps {
  // true en mode "modification d'un texte existant" (présence d'un :id
  // dans l'URL) — voir add-texte-section.tsx.
  isEditMode: boolean
}

// Section "Document" : corps du texte juridique, avec mise en forme riche
// (éditeur Lexical) et import PDF optionnel.
export function DocumentSection({ isEditMode }: DocumentSectionProps) {
  // Même source que isEditMode (présence d'un :id dans l'URL) — nécessaire
  // ici pour pouvoir aller chercher les documents déjà liés à ce texte.
  const { id } = useParams<{ id: string }>()

  const documentHtml = useAddTexteStore((s) => s.documentHtml)
  const files = useAddTexteStore((s) => s.files)
  const setFiles = useAddTexteStore((s) => s.setFiles)
  const documentsLoading = useAddTexteStore((s) => s.documentsLoading)
  const setDocumentsLoading = useAddTexteStore((s) => s.setDocumentsLoading)
  const documentsPrefillFailed = useAddTexteStore((s) => s.documentsPrefillFailed)
  const setDocumentsPrefillFailed = useAddTexteStore(
    (s) => s.setDocumentsPrefillFailed
  )
  const setDocumentHtml = useAddTexteStore((s) => s.setDocumentHtml)
  const hasPrefilled = useAddTexteStore((s) => s.hasPrefilled)
  const setContentDirty = useAddTexteStore((s) => s.setContentDirty)
  const [detailsVisible, setDetailsVisible] = useState(false)
  const [missingDocuments, setMissingDocuments] = useState<MissingTexteDocument[]>([])
  const [failedDocumentIds, setFailedDocumentIds] = useState<number[]>([])
  const [checkError, setCheckError] = useState<string | null>(null)
  const [unlinkError, setUnlinkError] = useState<string | null>(null)
  const [confirmDocument, setConfirmDocument] = useState<MissingTexteDocument | null>(null)
  const [unlinking, setUnlinking] = useState(false)

  const handleUnlink = async () => {
    if (!id || !confirmDocument || unlinking) return
    setUnlinking(true)
    setUnlinkError(null)
    try {
      await unlinkMissingTexteDocument(id, confirmDocument.id)
      const remaining = failedDocumentIds.filter((documentId) => documentId !== confirmDocument.id)
      setFailedDocumentIds(remaining)
      setMissingDocuments((current) => current.filter((doc) => doc.id !== confirmDocument.id))
      // Les autres fichiers chargés restent dans le formulaire : préserve
      // aussi les ajouts/retraits locaux qui n'ont pas encore été enregistrés.
      if (remaining.length === 0) setDocumentsPrefillFailed(false)
      setConfirmDocument(null)
    } catch (error) {
      console.error("Dissociation du document manquant impossible :", error)
      setUnlinkError("Dissociation refusée ou impossible. Vérifiez l'état du fichier sur le serveur.")
    } finally {
      setUnlinking(false)
    }
  }


  // Analyse en direct (SSE) des fichiers importés : dès qu'un fichier est
  // sélectionné dans LexicalDocEditor, il est envoyé à
  // /qualites-documents/analyze-stream et sa progression (page par page,
  // score) alimente la mini console affichée ci-dessous.
  const {
    analyses,
    analyzeFile,
    getFullText,
    keyFor,
  } = useDocumentAnalysis()

  // Poignée impérative de l'éditeur Lexical — sert uniquement au
  // préremplissage déclenché depuis la bannière de validation
  // (insertMarkdownAtCursor), en dehors du flux normal onChange/initialHtml.
  const editorRef = useRef<LexicalDocEditorHandle>(null)

  // L'insertion est réutilisable autant de fois que demandé, sans dismiss.
  const handleInsertExtractedText = useCallback(
    (file: File) => {
      const entry = analyses.get(keyFor(file))
      if (entry?.status !== "done") return
      const text = getFullText(entry)
      if (text.trim()) editorRef.current?.insertMarkdownAtCursor(text)
    },
    [analyses, keyFor, getFullText]
  )

  const handleDocumentChange = useCallback(
    (html: string) => {
      // Ne jamais écraser le HTML serveur avec l'état vide de Lexical
      // pendant le préremplissage d'un texte existant.
      if (isEditMode && !hasPrefilled) return
      setDocumentHtml(html)
      if (hasPrefilled || !isEditMode) setContentDirty(true)
    },
    [setDocumentHtml, hasPrefilled, isEditMode, setContentDirty]
  )

  // ── Préremplissage des documents existants (mode édition) ────────────────
  // `hasPrefilled` signale que l'entête et l'éditeur ont été préremplis.
  // L'effet peut être réexécuté en StrictMode : sa cleanup ignore le résultat
  // obsolète, et le nouvel effet relance normalement le téléchargement.

  useEffect(() => {
    if (!isEditMode || !id || !hasPrefilled) return
    let cancelled = false
    setDocumentsLoading(true)
    setDocumentsPrefillFailed(false)
    setMissingDocuments([])
    setFailedDocumentIds([])
    setCheckError(null)
    setUnlinkError(null)

    fetchTexteDocumentsAsFiles(id)
      .then(async ({ files: fetchedFiles, totalDocuments, failedCount, failedDocumentIds: failedIds }) => {
        if (cancelled) return

        if (failedCount > 0) {
          // Échec total ou partiel : `fetchedFiles` ne représente PAS
          // l'état réel des documents du texte (il en manque au moins un).
          // On affiche quand même ce qui a pu être récupéré (pour l'aperçu),
          // mais on NE DOIT PAS laisser le formulaire envoyer `files` tel
          // quel au backend — voir documentsPrefillFailed dans
          // add-texte-section.tsx, qui omet alors le champ `files` de la
          // requête pour ne jamais toucher aux documents liés.
          if (fetchedFiles.length > 0) setFiles(fetchedFiles)
          setDocumentsPrefillFailed(true)
          setFailedDocumentIds(failedIds)
          try {
            const confirmed = await fetchMissingTexteDocuments(id)
            if (cancelled) return
            setMissingDocuments(confirmed.filter((doc) => failedIds.includes(doc.id)))
          } catch (error) {
            if (cancelled) return
            console.error("Vérification des documents manquants impossible :", error)
            setCheckError("La vérification des fichiers est indisponible. Aucune dissociation n'est autorisée.")
          }
          console.error(
            `Préremplissage des documents incomplet : ${failedCount}/${totalDocuments} document(s) n'ont pas pu être rechargés.`
          )
          return
        }

        // Aucun échec : soit le texte n'a réellement aucun document
        // (totalDocuments === 0), soit tous ont été récupérés avec succès.
        // Dans les deux cas, `fetchedFiles` reflète fidèlement l'état réel.
        setFiles(fetchedFiles)
      })
      .catch((err) => {
        // Échec de fetchDocumentsByTexteId lui-même (avant même de savoir
        // combien de documents existent) : à traiter avec la même prudence
        // qu'un échec total — on ne sait pas ce qui est réellement lié.
        if (cancelled) return
        setDocumentsPrefillFailed(true)
        console.error("Préremplissage des documents impossible :", err)
      })
      .finally(() => {
        // Débloque la soumission du formulaire même si le fetch a échoué
        // ou n'a rien renvoyé — mieux vaut permettre l'enregistrement
        // (voir documentsPrefillFailed pour la protection des documents)
        // que de bloquer indéfiniment le bouton.
        if (!cancelled) setDocumentsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [
    isEditMode,
    id,
    hasPrefilled,
    setFiles,
    setDocumentsLoading,
    setDocumentsPrefillFailed,
  ])

  return (
    <SectionCard
      icon={<FileText className="h-4 w-4" />}
      title="Document"
      subtitle="Corps du texte juridique — mise en forme riche disponible"
    >
      <div className="relative space-y-3">
        {/* En édition, les fichiers déjà associés sont préchargés dans la même
            zone que les nouveaux fichiers. Les retraits restent locaux jusqu'au save. */}
        <UploadDocument
          files={files}
          onFilesChange={(nextFiles) => {
            setFiles(nextFiles)
            if (isEditMode) setContentDirty(true)
          }}
          analyses={analyses}
          onAnalyze={analyzeFile}
          onInsert={handleInsertExtractedText}
          keyFor={keyFor}
          disabled={isEditMode && (!hasPrefilled || documentsLoading)}
          texteId={isEditMode ? id : undefined}
        />
        {isEditMode && documentsPrefillFailed && (
          <div role="alert" className="space-y-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-3 text-sm">
            <div className="flex items-start gap-2 text-destructive">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                Certains documents existants n'ont pas pu être chargés. Vous pouvez modifier
                le texte, mais les ajouts et retraits de documents ne seront pas enregistrés
                tant que ce problème n'est pas résolu.
              </div>
            </div>
            <Button type="button" size="sm" variant="outline" onClick={() => setDetailsVisible((v) => !v)}>
              {detailsVisible ? "Masquer les détails" : "Détails des documents introuvables"}
            </Button>
            {detailsVisible && (
              <div className="space-y-2">
                {checkError && <p className="text-destructive">{checkError}</p>}
                {unlinkError && <p className="text-destructive">{unlinkError}</p>}
                {missingDocuments.length === 0 && (
                  <p className="text-muted-foreground">
                    Aucun fichier n'est confirmé absent du serveur. Les autres échecs de chargement
                    (réseau, autorisation, etc.) ne permettent pas de dissocier un document.
                  </p>
                )}
                {missingDocuments.map((document) => (
                  <div key={document.id} className="space-y-2 rounded-md border bg-background p-3">
                    <p className="font-medium">{document.nom || `Document #${document.id}`}</p>
                    <p className="break-all font-mono text-xs text-muted-foreground">
                      Chemin relatif : {document.chemin_relatif || "Non renseigné"}
                    </p>
                    <Button
                      type="button" size="sm" variant="destructive"
                      onClick={() => { setUnlinkError(null); setConfirmDocument(document) }}
                    >
                      <Unlink className="mr-2 h-4 w-4" /> Dissocier
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        <AlertDialog open={confirmDocument !== null} onOpenChange={(open) => { if (!open && !unlinking) setConfirmDocument(null) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Dissocier ce document introuvable ?</AlertDialogTitle>
              <AlertDialogDescription>
                L'association avec le texte sera supprimée immédiatement dans PostgreSQL.
                Le contenu Lexical, les autres pièces jointes et ChromaDB ne seront pas modifiés.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <p className="break-all text-xs text-muted-foreground">{confirmDocument?.chemin_relatif || "Chemin non renseigné"}</p>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={unlinking}>Annuler</AlertDialogCancel>
              <AlertDialogAction disabled={unlinking} onClick={(event) => { event.preventDefault(); void handleUnlink() }}>
                {unlinking && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Confirmer la dissociation
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <AnalysisConsole analyses={analyses} />

        {(!isEditMode || hasPrefilled) ? (
          <LexicalDocEditor
            key={isEditMode ? `texte:${id}` : "nouveau-texte"}
            ref={editorRef}
            placeholder="Rédigez le contenu du texte juridique ici…"
            minHeight={520}
            onChange={handleDocumentChange}
            initialHtml={documentHtml}
          />
        ) : (
          <div className="flex min-h-52 items-center justify-center rounded-lg border bg-muted/30 text-sm text-muted-foreground">
            Chargement du contenu du texte…
          </div>
        )}
      </div>
    </SectionCard>
  )
}