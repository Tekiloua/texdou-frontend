import type { ChangeEvent, KeyboardEvent, RefObject } from "react"
import { ArrowUp, Check, ChevronDown, Mic, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

// Classes partagées (tokens shadcn) — identiques à la page "Statut de texte".
const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"

// Purement décoratif pour le moment : aucun endpoint backend ne consomme
// encore ce choix (le modèle utilisé est fixé côté serveur).
// const MODELS = ["Modele 1", "Modele 2", "Modele 3","Modele 4"]
// const EFFORTS = ["Faible", "Moyen", "Élevé"]

interface ChatComposerProps {
  value: string
  onChange: (e: ChangeEvent<HTMLTextAreaElement>) => void
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void
  onSend: () => void
  disabled: boolean
  hasMessages: boolean
  selectedModel: string
  onSelectModel: (model: string) => void
  selectedEffort: string
  onSelectEffort: (effort: string) => void
  inputRef: RefObject<HTMLTextAreaElement | null>
}

export function ChatComposer({
  value,
  onChange,
  onKeyDown,
  onSend,
  disabled,
  hasMessages,
  inputRef,
}: ChatComposerProps) {
  return (
    <div
      className={`w-full ${!hasMessages ? "max-w-[47.5rem]" : "max-w-[50rem]"} mx-auto rounded-3xl border border-foreground/30 bg-background p-2.5 shadow-xs focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25 sm:p-3`}
    >
      <textarea
        ref={inputRef}
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={
          hasMessages ? "Continuez la conversation…" : "Posez votre question…"
        }
        disabled={disabled}
        rows={1}
        className="max-h-40 w-full resize-none bg-transparent px-1.5 pt-1 text-sm leading-relaxed placeholder:text-muted-foreground focus:outline-none disabled:opacity-60 sm:text-base"
      />

      <div className="mt-2 flex items-center justify-end gap-1">
       <div className="flex min-w-0 items-center gap-0.5 sm:gap-1">
          <Button
            onClick={onSend}
            disabled={value.trim() === "" || disabled}
            aria-label="Envoyer"
            className={`flex size-8 shrink-0 items-center justify-center rounded-full p-0 disabled:opacity-40 ${BTN_PRIMARY}`}
          >
            <ArrowUp size={16} />
          </Button>
        </div>
      </div>
    </div>
  )
}