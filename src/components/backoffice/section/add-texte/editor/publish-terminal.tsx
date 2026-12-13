import type { TextSaveProgressEvent } from "@/api/api"
import { FloatingTerminal } from "./floating-terminal"

export type PublishStatus = "idle" | "running" | "success" | "error"

interface PublishTerminalProps {
  status: PublishStatus
  // Lignes de log déjà formatées (voir buildLogLine dans
  // add-texte-section.tsx), construites à partir des vrais events reçus du
  // flux SSE /rag/ingest-progress/{texte_id} — plus aucune simulation ici.
  lines: string[]
  errorMessage?: string | null
  onClose: () => void
  // N'affiche "Réinitialiser" qu'en mode création (pas en édition, où la
  // page navigue de toute façon vers le backoffice à la fermeture).
  showReset: boolean
  onReset: () => void
}

// Terminal flottant affichant la progression RÉELLE du chunking sémantique,
// de l'embedding et de l'upsert Chroma pendant la publication d'un texte
// (voir subscribeIngestProgress dans api.ts et stream_ingest_progress côté
// backend). Aucune animation simulée : chaque ligne correspond à un event
// SSE effectivement reçu.
export function PublishTerminal({
  status,
  lines,
  errorMessage,
  onClose,
  showReset,
  onReset,
}: PublishTerminalProps) {
  if (status === "idle") return null

  const isRunning = status === "running"

  return (
    <FloatingTerminal
      title="sauvegarde-rag — terminal"
      open
      canClose={!isRunning}
      onClose={onClose}
      position="bottom-right"
      statusLabel={isRunning ? "enregistrement / indexation en cours…" : status === "success" ? "Terminé" : "Échec"}
      footer={
        !isRunning && status === "success" && showReset ? (
          <button
            type="button"
            onClick={onReset}
            className="w-full rounded-md border border-primary/40 bg-background px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-primary/10"
          >
            Réinitialiser le formulaire
          </button>
        ) : undefined
      }
    >
      {lines.length === 0 && isRunning && (
        <div className="text-muted-foreground">
          <span className="text-muted-foreground">$</span> connexion au flux d'indexation…
        </div>
      )}

      {lines.map((line, i) => (
        <div key={i} className="text-foreground">
          <span className="text-muted-foreground">$</span> {line}
        </div>
      ))}

      {status === "success" && (
        <div className="mt-1 flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
          <span className="text-muted-foreground">$</span>
          ✓ Enregistrement confirmé — ChromaDB synchronisé.
        </div>
      )}

      {status === "error" && (
        <div className="mt-1 flex items-center gap-1.5 text-destructive">
          <span className="text-muted-foreground">$</span>
          ✗ Échec de l'enregistrement{errorMessage ? ` — ${errorMessage}` : ""}.
        </div>
      )}
    </FloatingTerminal>
  )
}

// Traduit un event SSE brut en ligne de log lisible, affichée telle quelle
// dans le terminal. Centralisé ici pour que add-texte-section.tsx n'ait
// qu'à accumuler ces lignes sans connaître le détail du format des events.
export function formatIngestProgressLine(event: TextSaveProgressEvent): string | null {
  switch (event.type) {
    case "rollback_start":
      return "Erreur détectée — annulation de la transaction SQL et restauration ChromaDB…"
    case "rollback_done":
      return event.sql_ok && event.chroma_ok
        ? "Transaction SQL annulée et vecteurs antérieurs restaurés"
        : "ATTENTION : compensation incomplète — vérifier SQL et ChromaDB"
    case "sql_ready":
      return "Données SQL préparées — transaction en attente de confirmation"
    case "cleanup_start":
      return "Préparation de la mise à jour des vecteurs existants…"
    case "skipped":
      return "Indexation déjà à jour — aucun changement de contenu"
    case "chunking_start":
      return "Découpage sémantique du contenu en cours…"
    case "chunking_done":
      return `Découpage terminé — ${event.chunks_total ?? 0} chunk(s) identifié(s)`
    case "embedding_progress":
      return `Embedding — lot ${event.batch}/${event.total_batches} (${event.chunks_embedded}/${event.chunks_total} chunks)`
    case "upsert_progress":
      return `Indexation ChromaDB — ${event.chunks_upserted}/${event.chunks_total} chunks upsertés`
    case "done":
      return event.chunks_indexed
        ? `Indexation terminée — ${event.chunks_indexed} chunk(s) au total`
        : "Aucun contenu à indexer pour ce texte."
    case "error":
      return null // géré séparément via errorMessage
    default:
      return null
  }
}