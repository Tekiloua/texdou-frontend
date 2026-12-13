import { useEffect, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Database } from "lucide-react"
import {
  CODE_DOUANES_QUERY_KEY,
  getApiErrorMessage,
  indexArticleRequest,
} from "@/api/code_douane" // ← adapter au chemin réel (dossier api/)
import type { Article, Chapitre, SectionDouane, Titre } from "./types/code-douane-types"
import { BTN_OUTLINE, BTN_PRIMARY } from "./form-styles"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  titre?: Titre
  chapitre?: Chapitre
  article?: Article
  section?: SectionDouane
}

type Status = "idle" | "running" | "done" | "error"
type ApiState = "pending" | "ok" | "error"
type Line = { kind: "cmd" | "info" | "ok" | "error"; text: string }

const STEP_DELAY = 700

/**
 * Dialog de (ré)indexation d'un article : 1 article = exactement 1 chunk.
 * L'appel API réel (POST /code-douanes/articles/{id}/index) part au clic sur
 * "Réindexer" ; les lignes du terminal défilent pendant ce temps, et la ligne
 * finale (succès ou erreur) n'apparaît qu'une fois la réponse du serveur reçue.
 */
export const ArticleIndexDialog = ({
  open,
  onOpenChange,
  titre,
  chapitre,
  article,
  section,
}: Props) => {
  const queryClient = useQueryClient()
  const [status, setStatus] = useState<Status>("idle")
  const [apiState, setApiState] = useState<ApiState>("pending")
  const [errorMsg, setErrorMsg] = useState("")
  const [shown, setShown] = useState(0)

  const prefix =
    titre && chapitre && article
      ? `Titre ${titre.numero} — ${titre.titre} > Chapitre ${chapitre.numero} — ${chapitre.titre} > ${section ? `Section ${section.numero} — ${section.titre} > ` : ""}Article ${article.numero}${article.titre ? ` — ${article.titre}` : ""}`
      : ""
  const chunkText = article ? `${prefix}\n\n${article.contenu}` : ""
  const tokens = Math.ceil(chunkText.length / 4)

  // Étapes affichées pendant que le serveur travaille
  const steps: Line[] = article
    ? [
        { kind: "cmd", text: `$ index --article ${article.numero} --mode reindex` },
        { kind: "info", text: "› Conservation de l’article entier dans un seul chunk…" },
        { kind: "info", text: "› Ajout du préfixe hiérarchique (Titre > Chapitre > Section facultative > Article)…" },
        { kind: "info", text: `› Calcul de l'embedding (${chunkText.length} caractères, ~${tokens} tokens)…` },
        { kind: "info", text: "› Mise à jour des vecteurs de l’article dans la collection Code…" },
      ]
    : []

  const finalLine: Line | null =
    status === "done" && article
      ? { kind: "ok", text: `✔ Article ${article.numero} indexé avec succès` }
      : status === "error"
        ? { kind: "error", text: `✖ Échec de l'indexation : ${errorMsg}` }
        : null

  // Réinitialise à chaque ouverture
  useEffect(() => {
    if (open) {
      setStatus("idle")
      setApiState("pending")
      setErrorMsg("")
      setShown(0)
    }
  }, [open, article?.id])

  // Affiche les étapes l'une après l'autre, puis attend la réponse du serveur
  useEffect(() => {
    if (status !== "running") return
    if (shown < steps.length) {
      const timer = setTimeout(() => setShown((n) => n + 1), STEP_DELAY)
      return () => clearTimeout(timer)
    }
    if (apiState === "ok") setStatus("done")
    else if (apiState === "error") setStatus("error")
  }, [status, shown, steps.length, apiState])

  function start() {
    if (!article) return
    setShown(1)
    setApiState("pending")
    setErrorMsg("")
    setStatus("running")

    indexArticleRequest(article.id)
      .then(() => {
        setApiState("ok")
        queryClient.invalidateQueries({ queryKey: CODE_DOUANES_QUERY_KEY })
      })
      .catch((e) => {
        setErrorMsg(getApiErrorMessage(e))
        setApiState("error")
      })
  }

  const lineColor: Record<Line["kind"], string> = {
    cmd: "text-foreground",
    info: "text-muted-foreground",
    ok: "text-primary font-semibold",
    error: "text-destructive font-semibold",
  }

  const visibleLines = [...steps.slice(0, shown), ...(finalLine ? [finalLine] : [])]

  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        // Pas de fermeture pendant l'indexation
        if (!o && status === "running") return
        onOpenChange(o)
      }}
    >
      <AlertDialogContent
        // Styles inline : ils l'emportent sur toute limite de largeur définie
        // dans alert-dialog.tsx (max-w-xs / sm:max-w-sm selon la taille)
        style={{ width: "min(60rem, calc(100vw - 2rem))", maxWidth: "none" }}
        className="flex max-h-[90vh] flex-col gap-0 bg-card p-0"
      >
        <AlertDialogHeader className="shrink-0 border-b px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Database className="size-4" />
            </span>
            <div className="space-y-0.5">
              <AlertDialogTitle className="text-base leading-none font-semibold">
                Indexer l'article
              </AlertDialogTitle>
              <AlertDialogDescription className="text-sm">
                Contenu envoyé à l'index (un article = un chunk).
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>

        <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto px-6 py-5">
          {/* Aperçu du chunk : hiérarchie + contenu */}
          <div className="overflow-hidden rounded-md border border-border bg-muted/30 text-foreground">
            <p className="border-b border-border bg-muted px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
              {prefix}
            </p>
            <p className="max-h-[40vh] overflow-y-auto px-3 py-3 text-sm leading-relaxed whitespace-pre-line">
              {article?.contenu}
            </p>
          </div>

          {/* Terminal */}
          {status !== "idle" && (
            <div
              className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground"
              role="log"
              aria-live="polite"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border bg-muted px-3 py-2">
                <div className="flex items-center gap-2">
                  <span className="flex gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                  </span>
                  <span className="ml-1.5 truncate font-mono text-[11px] text-muted-foreground">
                    indexation — article {article?.numero}
                  </span>
                </div>
                {status === "running" && (
                  <span className="flex items-center gap-1.5 text-[10px] text-primary">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
                    </span>
                    Indexation…
                  </span>
                )}
              </div>
              <div className="max-h-48 space-y-1.5 overflow-y-auto bg-card p-3 font-mono text-[11px] leading-relaxed">
                {visibleLines.map((l, i) => (
                  <p key={i} className={lineColor[l.kind]}>
                    {l.text}
                  </p>
                ))}
                {status === "running" && (
                  <span className="inline-block h-3 w-1.5 animate-pulse bg-primary align-middle" />
                )}
              </div>
            </div>
          )}
        </div>

        {/* Confirmation en bas */}
        <AlertDialogFooter className="shrink-0 border-t bg-muted/40 px-6 py-4 sm:justify-between">
          <p className="self-center text-xs text-muted-foreground">
            {status === "idle" &&
              "Confirmer la réindexation ? L'ancien vecteur de cet article sera remplacé."}
            {status === "running" &&
              (shown >= steps.length && apiState === "pending"
                ? "En attente de la réponse du serveur…"
                : "Indexation en cours…")}
            {status === "done" && "Indexation terminée."}
            {status === "error" && "L'indexation a échoué. Vous pouvez réessayer."}
          </p>
          <div className="flex gap-2">
            {status === "done" ? (
              <Button className={BTN_PRIMARY} onClick={() => onOpenChange(false)}>
                Fermer
              </Button>
            ) : (
              <>
                <AlertDialogCancel
                  className={BTN_OUTLINE}
                  disabled={status === "running"}
                >
                  {status === "error" ? "Fermer" : "Annuler"}
                </AlertDialogCancel>
                <Button
                  className={BTN_PRIMARY}
                  disabled={status === "running"}
                  onClick={start}
                >
                  {status === "error" ? "Réessayer" : "Réindexer"}
                </Button>
              </>
            )}
          </div>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}