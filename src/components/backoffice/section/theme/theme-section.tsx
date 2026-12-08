import { useMemo } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertCircle, Layers } from "lucide-react"
import { useQuery } from "@tanstack/react-query"
import {
  fetchThemes,
  flattenThemes,
  type ApiTheme,
  type ThemeRow,
} from "./types/theme-types"
import { ThemeFormCard } from "./theme-form-card"
import { ThemeTableCard } from "./theme-table-card"

// ---------- Composant principal ----------

export const ThemeSection = () => {
  const {
    data: dataThemes,
    isLoading: isLoadingThemes,
    isError: isErrorThemes,
  } = useQuery<ApiTheme[]>({
    queryKey: ["themes"],
    queryFn: fetchThemes,
  })

  /** Liste aplatie ordonnée pour l'affichage (parent → enfants en retrait) */
  const flatRows = useMemo<ThemeRow[]>(
    () => flattenThemes(dataThemes ?? []),
    [dataThemes]
  )

  return (
    <TooltipProvider delayDuration={150}>
      <div className="h-full w-full overflow-y-auto bg-background p-6 sm:p-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
          {/* En-tête */}
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Layers className="size-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Thème de texte
              </h1>
              <p className="text-sm text-muted-foreground">
                Organisez les textes douaniers par thème
              </p>
            </div>
          </div>

          {isLoadingThemes ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Skeleton className="h-96 rounded-xl lg:col-span-1" />
              <Skeleton className="h-96 rounded-xl lg:col-span-2" />
            </div>
          ) : isErrorThemes ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" />
              Erreur lors du chargement des thèmes.
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              {/* Formulaire d'ajout */}
              <ThemeFormCard flatRows={flatRows} />

              {/* Liste des thèmes */}
              <ThemeTableCard flatRows={flatRows} />
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}