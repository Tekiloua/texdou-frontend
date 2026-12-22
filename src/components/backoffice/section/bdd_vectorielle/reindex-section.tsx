import { useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { AlertCircle, CheckCircle2, Database, RefreshCw } from "lucide-react"
import { modelesApi } from "@/api/modeles"
import { useAccess } from "@/hooks/use-access"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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

function ConfigRow({
  label,
  model,
  url,
}: {
  label: string
  model: string | null | undefined
  url: string | null | undefined
}) {
  return (
    <div className="min-w-0 space-y-1.5 rounded-lg border border-border/70 bg-muted/20 p-3">
      <p className="text-xs font-semibold text-foreground">{label}</p>
      <p
        className="font-mono text-xs break-all text-foreground"
        title={model || undefined}
      >
        {model || "Modèle non renseigné"}
      </p>
      <p
        className="font-mono text-[11px] break-all text-muted-foreground"
        title={url || undefined}
      >
        {url || "URL non renseignée"}
      </p>
    </div>
  )
}

export function ReindexSection() {
  const { canAccess } = useAccess()
  const queryClient = useQueryClient()
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const allowed = canAccess("modeles:read", ["expert"])
  const canReindex = canAccess("rag:reindex", ["expert"])

  const query = useQuery({
    queryKey: ["rag-reindex-status"],
    queryFn: modelesApi.reindexStatus,
    enabled: allowed,
    refetchInterval: (q) =>
      q.state.data?.latest_job?.status === "running" ? 1500 : false,
  })
  const launch = useMutation({
    mutationFn: modelesApi.startReindex,
    onSuccess: async () => {
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ["rag-reindex-status"] })
    },
    onError: (e: unknown) =>
      setError(e instanceof Error ? e.message : "Erreur de lancement"),
  })

  if (!allowed) return null

  const data = query.data
  const job = data?.latest_job
  const running = job?.status === "running"
  const progress = job
    ? Math.min(100, Math.round((job.processed / Math.max(1, job.total)) * 100))
    : 0
  const sameConfiguration = data
    ? data.indexed_embedding_model === data.configured_embedding_model &&
      data.indexed_embedding_url === data.configured_embedding_url
    : false

  return (
    <Card className="border-border shadow-sm">
      <CardHeader className="pb-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RefreshCw className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle className="text-base">
              Reconstruire l'index des textes
            </CardTitle>
            <CardDescription className="mt-1 text-xs leading-relaxed">
              Recalcul des embeddings des chunks existants dans ChromaDB, sans
              lecture des textes SQL.
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {query.isLoading && (
          <p className="text-sm text-muted-foreground">
            Chargement de l'index…
          </p>
        )}
        {query.isError && (
          <Alert variant="destructive">
            <AlertCircle className="size-4" />
            <AlertTitle>Statut indisponible</AlertTitle>
            <AlertDescription>
              Impossible de récupérer l'état de l'index. Vérifie le backend.
            </AlertDescription>
          </Alert>
        )}

        {data && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-primary/5 px-3 py-2.5 ring-1 ring-primary/15 ring-inset">
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <Database className="size-4 shrink-0 text-primary" />
                <span className="text-muted-foreground">
                  Collection active :
                </span>
                <span
                  className="max-w-[220px] truncate font-mono font-medium"
                  title={data.active_collection}
                >
                  {data.active_collection}
                </span>
              </div>
              <Badge variant="secondary">{data.total_chunks} chunks</Badge>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">Embeddings</p>
                {sameConfiguration && !data.needs_reindex ? (
                  <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-3.5" /> Synchronisés
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
                    <AlertCircle className="size-3.5" /> À vérifier
                  </span>
                )}
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <ConfigRow
                  label="Index actuel"
                  model={data.indexed_embedding_model}
                  url={data.indexed_embedding_url}
                />
                <ConfigRow
                  label="Configuration utilisée"
                  model={data.configured_embedding_model}
                  url={data.configured_embedding_url}
                />
              </div>
            </div>

            {data.needs_reindex && (
              <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-800 dark:text-amber-300">
                La nouvelle configuration d’embedding est utilisée
                immédiatement. Les anciens vecteurs restent présents et peuvent
                être incompatibles jusqu’à leur reconstruction.
              </p>
            )}

            {job && (
              <div className="space-y-2 border-t border-border pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-muted-foreground">
                    Dernière reconstruction #{job.id} · {job.processed}/
                    {job.total} éléments
                  </span>
                  <Badge
                    variant={
                      job.status === "failed" ? "destructive" : "secondary"
                    }
                  >
                    {running
                      ? "En cours"
                      : job.status === "completed"
                        ? "Terminée"
                        : job.status === "failed"
                          ? "Échec"
                          : job.status}
                  </Badge>
                </div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-label="Progression de la reconstruction"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                {job.error && (
                  <p role="alert" className="text-xs text-destructive">
                    {job.error}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
              <p className="max-w-sm text-xs text-muted-foreground">
                L'ancienne collection reste active jusqu'à validation du nouvel
                index.
              </p>
              <Button
                className="cursor-pointer gap-2 bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 disabled:cursor-not-allowed"
                disabled={!canReindex || running || launch.isPending}
                onClick={() => setConfirm(true)}
              >
                <RefreshCw
                  className={`size-4 ${running ? "animate-spin" : ""}`}
                />
                Reconstruire l'index
              </Button>
            </div>
          </>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <AlertDialog open={confirm} onOpenChange={setConfirm}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Lancer la réindexation ?</AlertDialogTitle>
              <AlertDialogDescription>
                Les chunks existants seront vectorisés avec le modèle configuré,
                sans nouveau découpage. L'ancienne collection restera active
                jusqu'à validation complète. Cette opération peut générer des
                coûts OpenRouter.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={() => launch.mutate()}
              >
                Lancer manuellement
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}
