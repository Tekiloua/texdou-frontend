import { useState } from "react"
import {
  Check,
  Clock,
  Loader2,
  MessageSquare,
  Pencil,
  Plus,
  Settings,
  Trash2,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import type { ConversationRecord } from "@/api/api"

// Classes partagées (tokens shadcn) — identiques à la page "Statut de texte".
const INPUT =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"

function formatDate(date: Date): string {
  const d = new Date(date)
  const today = new Date()
  if (d.toDateString() === today.toDateString()) return "Aujourd'hui"
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return "Hier"
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

function formatNumber(n: number): string {
  return n.toLocaleString("fr-FR")
}

// ── HistorySheet ──────────────────────────────────────────────────────────────
// Sheet shadcn/ui ouvert depuis le bouton "options" du header du chat. Contient
// la liste des conversations + le renommage de la conversation active.

interface HistorySheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  conversations: ConversationRecord[]
  activeId: number | null
  isLoading: boolean
  onSelect: (id: number) => void
  onNew: () => void
  onDelete: (id: number) => void
  onRename: (id: number, titre: string) => void
}

export function HistorySheet({
  open,
  onOpenChange,
  conversations,
  activeId,
  isLoading,
  onSelect,
  onNew,
  onDelete,
  onRename,
}: HistorySheetProps) {
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editValue, setEditValue] = useState<string>("")

  const groups = conversations.reduce<Record<string, ConversationRecord[]>>(
    (acc, conv) => {
      const label = formatDate(new Date(conv.created_at))
      if (!acc[label]) acc[label] = []
      acc[label].push(conv)
      return acc
    },
    {}
  )

  const startEditing = (conv: ConversationRecord): void => {
    setEditingId(conv.id)
    setEditValue(conv.titre ?? "")
  }

  const commitEditing = (): void => {
    const titre = editValue.trim()
    if (editingId !== null && titre !== "") {
      onRename(editingId, titre)
    }
    setEditingId(null)
    setEditValue("")
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[88%] flex-col gap-0 p-0 sm:w-[380px]"
      >
        <SheetHeader className="border-b px-4 py-4">
          <SheetTitle className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary">
              <MessageSquare size={14} className="text-primary-foreground" />
            </div>
            Historique
          </SheetTitle>
        </SheetHeader>

        <div className="p-3">
          <Button
            onClick={() => {
              onNew()
              onOpenChange(false)
            }}
            className={`h-9 w-full gap-2 text-xs ${BTN_PRIMARY}`}
          >
            <Plus size={14} />
            Nouvelle conversation
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {isLoading && (
            <div className="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
              <Loader2 size={14} className="animate-spin" />
              Chargement…
            </div>
          )}

          {!isLoading &&
            Object.entries(groups).map(([label, convs]) => (
              <div key={label} className="mb-3">
                <div className="flex items-center gap-1.5 px-2 py-1.5">
                  <Clock size={11} className="text-muted-foreground" />
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {label}
                  </span>
                </div>

                {convs.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => {
                      if (editingId === conv.id) return
                      onSelect(conv.id)
                      onOpenChange(false)
                    }}
                    className={`group mb-0.5 flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 transition-colors ${
                      activeId === conv.id
                        ? "bg-muted text-foreground"
                        : "text-muted-foreground hover:bg-muted/50"
                    } `}
                  >
                    <MessageSquare size={13} className="shrink-0 opacity-60" />

                    {editingId === conv.id ? (
                      <Input
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault()
                            commitEditing()
                          }
                          if (e.key === "Escape") {
                            setEditingId(null)
                            setEditValue("")
                          }
                        }}
                        onBlur={commitEditing}
                        className={`h-6 flex-1 px-1.5 text-xs ${INPUT}`}
                      />
                    ) : (
                      <span className="flex-1 truncate text-xs">
                        {conv.titre ?? "Nouvelle conversation"}
                      </span>
                    )}

                    {editingId === conv.id ? (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          commitEditing()
                        }}
                        className="rounded p-0.5 text-primary hover:text-primary/80"
                      >
                        <Check size={12} />
                      </button>
                    ) : (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          startEditing(conv)
                        }}
                        className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-primary"
                      >
                        <Pencil size={12} />
                      </button>
                    )}

                    <button
                      onClick={(e: React.MouseEvent<HTMLButtonElement>) => {
                        e.stopPropagation()
                        onDelete(conv.id)
                      }}
                      className="rounded p-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-destructive"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ))}

          {!isLoading && conversations.length === 0 && (
            <p className="mt-8 px-4 text-center text-xs text-muted-foreground">
              Aucune conversation pour l'instant.
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

// ── SettingsPanel ─────────────────────────────────────────────────────────────
// NB: pas d'endpoint backend dédié aux statistiques de tokens pour le moment —
// panneau conservé à titre indicatif (données simulées).

const TOKEN_LIMIT = 500_000



// ── SettingsSheet ─────────────────────────────────────────────────────────────
// Panneau paramètres/consommation, ouvert depuis le toggle mobile du
// SiteHeader (auparavant une aside statique, devenue un Sheet pour rester
// responsive et cohérente avec HistorySheet).

interface SettingsSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  totalTokensUsed: number
  thresholdTokens: number
}

export function SettingsSheet({
  open,
  onOpenChange,
  totalTokensUsed,
  thresholdTokens,
}: SettingsSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-[88%] flex-col gap-0 p-0 sm:w-[380px]"
      >
        <SheetHeader className="border-b px-4 py-4">
          <SheetTitle className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary">
              <Settings size={14} className="text-primary-foreground" />
            </div>
            Paramètres
          </SheetTitle>
        </SheetHeader>
        <div className="space-y-2 p-4 text-sm">
          <p className="font-medium">Consommation de tokens</p>
          <p className="text-muted-foreground">{totalTokensUsed.toLocaleString("fr-FR")} / {thresholdTokens.toLocaleString("fr-FR")} tokens</p>
          <p className="text-xs text-muted-foreground">Le compteur est réinitialisé uniquement par un administrateur.</p>
        </div>
      </SheetContent>
    </Sheet>
  )
}