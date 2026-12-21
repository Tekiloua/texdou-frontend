import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangle,
  Database,
  FileX2,
  History,
  Loader2,
  MessagesSquare,
  RefreshCw,
  Trash2,
  Users,
  ChartNoAxesColumn,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  getResetCollections,
  executeReset,
  type ResetEvent,
  type ResetOperation,
} from "@/api/reset"

const actions: {
  key: ResetOperation
  label: string
  description: string
  icon: React.ElementType
}[] = [
  {
    key: "textes",
    label: "Textes douaniers",
    description: "Textes, liaisons, documents associés et vecteurs des textes.",
    icon: FileX2,
  },
  {
    key: "collections",
    label: "Collections ChromaDB",
    description:
      "Vider les vecteurs sans supprimer la structure des collections.",
    icon: Database,
  },
  {
    key: "utilisateurs",
    label: "Utilisateurs",
    description:
      "Supprimer tous les comptes ordinaires et leurs données dépendantes. Expert V2 est conservé.",
    icon: Users,
  },
  {
    key: "historiques",
    label: "Historiques",
    description:
      "Supprimer les historiques de modifications de statut des textes.",
    icon: History,
  },
  {
    key: "consommations",
    label: "Consommations IA",
    description:
      "Effacer les consommations et remettre à zéro les compteurs individuels.",
    icon: ChartNoAxesColumn,
  },
  {
    key: "conversations",
    label: "Conversations",
    description:
      "Supprimer toutes les conversations et tous les messages, Expert V2 inclus.",
    icon: MessagesSquare,
  },
]

// Utilise les tokens Shadcn UI pour préserver le contraste en thème clair et sombre.
const checkboxStyle =
  "size-5 shrink-0 rounded-[5px] border-2 border-primary/65 bg-background shadow-xs transition-colors data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"

export function ResetSection() {
  const queryClient = useQueryClient()
  const {
    data: collections = [],
    refetch,
    isFetching,
    isError,
  } = useQuery({
    queryKey: ["reset-collections"],
    queryFn: getResetCollections,
    retry: false,
  })
  const [selected, setSelected] = React.useState<string[]>([])
  const [deleteFiles, setDeleteFiles] = React.useState(false)
  const [historySelected, setHistorySelected] = React.useState(false)
  const [operation, setOperation] = React.useState<ResetOperation | null>(null)
  const [password, setPassword] = React.useState("")
  const [confirmed, setConfirmed] = React.useState(false)
  const [running, setRunning] = React.useState(false)
  const [events, setEvents] = React.useState<ResetEvent[]>([])
  const [error, setError] = React.useState("")
  const [completed, setCompleted] = React.useState(false)
  const [dialogOpen, setDialogOpen] = React.useState(false)

  function openConfirm(next: ResetOperation, oneCollection?: string) {
    if (next === "collections" && oneCollection) setSelected([oneCollection])
    setOperation(next)
    setEvents([])
    setError("")
    setCompleted(false)
    setPassword("")
    setConfirmed(false)
    setDialogOpen(true)
  }
  async function submit() {
    if (!operation || !password || !confirmed || running) return
    setRunning(true)
    setError("")
    setEvents([])
    setCompleted(false)
    try {
      await executeReset(
        {
          operation,
          password,
          confirmed: true,
          collections: operation === "collections" ? selected : undefined,
          delete_files: operation === "textes" && deleteFiles,
          history_categories:
            operation === "historiques" ? ["statuts_textes"] : undefined,
        },
        (e) => setEvents((prev) => [...prev, e])
      )
      setCompleted(true)
      await queryClient.invalidateQueries()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Une erreur est survenue.")
    } finally {
      setPassword("")
      setRunning(false)
    }
  }

  return (
    <div className="space-y-5">
      <Alert variant="destructive">
        <AlertTriangle className="size-4" />
        <AlertTitle>Zone de réinitialisation définitive</AlertTitle>
        <AlertDescription>
          Ces actions ne sont pas annulables. Sauvegardez PostgreSQL et ChromaDB
          avant toute opération. Le compte Expert V2 et les paramètres sont
          préservés.
        </AlertDescription>
      </Alert>
      <div className="grid gap-3">
        {actions.map(({ key, label, description, icon: Icon }) => (
          <Card key={key} className="gap-0 py-4 shadow-none">
            <CardHeader className="px-4 pb-3">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted">
                  <Icon className="size-4 text-muted-foreground" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <CardTitle className="text-sm">{label}</CardTitle>
                  <CardDescription className="text-xs leading-relaxed">
                    {description}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 px-4">
              {key === "textes" && (
                <label
                  htmlFor="reset-delete-files"
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50 has-[[data-state=checked]]:border-primary/50 has-[[data-state=checked]]:bg-primary/5"
                >
                  <Checkbox
                    id="reset-delete-files"
                    className={checkboxStyle}
                    checked={deleteFiles}
                    onCheckedChange={(v) => setDeleteFiles(v === true)}
                  />
                  <span className="text-sm leading-snug text-foreground">
                    Supprimer également les fichiers PDF et images physiques
                    liés aux textes
                  </span>
                </label>
              )}
              {key === "historiques" && (
                <label
                  htmlFor="reset-history"
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50 has-[[data-state=checked]]:border-primary/50 has-[[data-state=checked]]:bg-primary/5"
                >
                  <Checkbox
                    id="reset-history"
                    className={checkboxStyle}
                    checked={historySelected}
                    onCheckedChange={(v) => setHistorySelected(v === true)}
                  />
                  <span className="text-sm leading-snug text-foreground">
                    Historique des changements de statut des textes
                  </span>
                </label>
              )}
              {key === "collections" && (
                <div className="space-y-2 rounded-md border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Collections existantes
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void refetch()}
                      disabled={isFetching}
                    >
                      <RefreshCw className="size-3.5" /> Actualiser
                    </Button>
                  </div>
                  {isError && (
                    <p className="text-xs text-destructive">
                      Impossible de charger les collections.
                    </p>
                  )}
                  {!isFetching && !isError && collections.length === 0 && (
                    <p className="text-xs text-muted-foreground">
                      Aucune collection trouvée.
                    </p>
                  )}
                  {collections.map((col) => (
                    <div
                      key={col.name}
                      className="flex items-center gap-2 border-t border-border pt-2 first:border-0 first:pt-0"
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-accent/50">
                        <Checkbox
                          aria-label={`Sélectionner ${col.name}`}
                          className={checkboxStyle}
                          checked={selected.includes(col.name)}
                          onCheckedChange={(v) =>
                            setSelected((prev) =>
                              v === true
                                ? [
                                    ...prev.filter((n) => n !== col.name),
                                    col.name,
                                  ]
                                : prev.filter((n) => n !== col.name)
                            )
                          }
                        />
                        <span className="min-w-0 flex-1 truncate text-sm font-medium text-foreground">
                          {col.name}{" "}
                          <span className="font-normal text-muted-foreground">
                            ({col.count})
                          </span>
                        </span>
                      </label>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="shrink-0 text-destructive"
                        onClick={() => openConfirm("collections", col.name)}
                      >
                        Vider
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  className="text-destructive hover:text-destructive"
                  disabled={
                    running ||
                    (key === "collections" && selected.length === 0) ||
                    (key === "historiques" && !historySelected)
                  }
                  onClick={() => openConfirm(key)}
                >
                  <Trash2 className="size-4" />{" "}
                  {key === "collections"
                    ? "Vider la sélection"
                    : "Réinitialiser"}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <Dialog
        open={dialogOpen}
        onOpenChange={(v) => {
          if (!running) setDialogOpen(v)
        }}
      >
        <DialogContent
          className="max-h-[90dvh] overflow-y-auto sm:max-w-lg"
          showCloseButton={!running}
        >
          <DialogHeader>
            <DialogTitle>Confirmer la réinitialisation</DialogTitle>
            <DialogDescription>
              Opération : {actions.find((a) => a.key === operation)?.label}.
              Cette suppression est irréversible.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Alert variant="destructive">
              <AlertTriangle className="size-4" />
              <AlertDescription>
                Une sauvegarde est recommandée. La confirmation engage la
                suppression des données sélectionnées.
              </AlertDescription>
            </Alert>
            {!running && !completed && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="reset-password">
                    Mot de passe actuel Expert V2
                  </Label>
                  <Input
                    id="reset-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <label
                  htmlFor="reset-confirm"
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 transition-colors hover:bg-accent/50 has-[[data-state=checked]]:border-primary/50 has-[[data-state=checked]]:bg-primary/5"
                >
                  <Checkbox
                    id="reset-confirm"
                    className={checkboxStyle}
                    checked={confirmed}
                    onCheckedChange={(v) => setConfirmed(v === true)}
                  />
                  <span className="text-sm leading-snug text-foreground">
                    Je confirme avoir compris que cette opération supprime
                    définitivement les données.
                  </span>
                </label>
              </>
            )}
            {events.length > 0 && (
              <div
                className="max-h-52 space-y-2 overflow-y-auto rounded-md border bg-muted/30 p-3"
                role="log"
                aria-live="polite"
              >
                {events.map((event, i) => (
                  <p key={i} className="text-xs">
                    <span className="font-semibold">{event.step} :</span>{" "}
                    {event.detail}
                    {event.counts ? ` — ${JSON.stringify(event.counts)}` : ""}
                  </p>
                ))}
              </div>
            )}
            {running && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> Réinitialisation en
                cours…
              </div>
            )}
            {completed && (
              <p className="text-sm font-medium">
                Opération terminée. Les vues ont été actualisées.
              </p>
            )}
            {error && (
              <p className="text-sm text-destructive" role="alert">
                {error}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={running}
            >
              Fermer
            </Button>
            {!completed && (
              <Button
                variant="destructive"
                disabled={running || !password || !confirmed}
                onClick={() => void submit()}
              >
                {running ? "Traitement…" : "Confirmer la suppression"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
