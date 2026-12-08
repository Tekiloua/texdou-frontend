import { Sparkles, X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SuggestionBannerProps {
  title: string
  preview: string
  insertLabel?: string
  onInsert: () => void
  onIgnore: () => void
}

// Bannière générique "suggestion générée automatiquement" : utilisée pour
// le résumé et les mots-clés proposés après extraction VLM d'un document
// (voir mots-cles-resume-section.tsx), sur le même principe que
// ValidationBanner pour le texte extrait dans DocumentSection.
export function SuggestionBanner({
  title,
  preview,
  insertLabel = "Insérer",
  onInsert,
  onIgnore,
}: SuggestionBannerProps) {
  return (
    <div className="mb-3 flex items-start gap-3 rounded-md border border-primary/40 bg-primary/10 p-3 text-sm">
      <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{preview}</p>
        <div className="mt-2 flex gap-2">
          <Button
            type="button"
            size="sm"
            className="h-7 cursor-pointer border border-primary bg-primary px-2.5 text-xs text-primary-foreground shadow-xs hover:bg-primary/90 hover:text-primary-foreground"
            onClick={onInsert}
          >
            {insertLabel}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 cursor-pointer px-2.5 text-xs text-foreground hover:bg-foreground/10 hover:text-foreground"
            onClick={onIgnore}
          >
            <X className="mr-1 h-3 w-3" />
            Ignorer
          </Button>
        </div>
      </div>
    </div>
  )
}