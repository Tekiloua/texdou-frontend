import { useMemo } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Skeleton } from "@/components/ui/skeleton"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Plus } from "lucide-react"
import { AlertCircle, FolderTree } from "lucide-react"
import { fetchCategories } from "@/api/api"
import { useQuery } from "@tanstack/react-query"
import {
  flattenCategories,
  type ApiCategorie,
  type CategoryRow,
} from "./types/categorie-types"
import { CategoryFormCard } from "./categorie-form-card"
import { CategoryTableCard } from "./categorie-table-card"

// ---------- Composant principal ----------

export const CategorySection = () => {
  const {
    data: dataCategories,
    isLoading: isLoadingCategories,
    isError: isErrorCategories,
  } = useQuery<ApiCategorie[]>({
    queryKey: ["categories"],
    queryFn: fetchCategories,
  })

  /** Liste aplatie ordonnée pour l'affichage (parent → enfants en retrait) */
  const flatRows = useMemo<CategoryRow[]>(
    () => flattenCategories(dataCategories ?? []),
    [dataCategories]
  )

  return (
    <TooltipProvider delayDuration={150}>
      <div className="h-full w-full overflow-y-auto bg-background p-6 sm:p-8">
        <div className="mx-auto flex w-full min-w-0 flex-col gap-6">
          {/* En-tête */}
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <FolderTree className="size-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                Catégories de texte
              </h1>
              <p className="text-sm text-muted-foreground">
                Organisez les textes douaniers par catégorie
              </p>
            </div>
          </div>

          {isLoadingCategories ? (
            <div className="flex w-full flex-col gap-5">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-96 w-full rounded-xl" />
            </div>
          ) : isErrorCategories ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
            >
              <AlertCircle className="size-4 shrink-0" />
              Erreur lors du chargement des catégories.
            </div>
          ) : (
            <div className="flex w-full min-w-0 flex-col gap-5">
              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="ajout" className="overflow-hidden rounded-xl border bg-card px-0">
                  <AccordionTrigger className="px-5 py-4 hover:no-underline hover:bg-muted/40 [&>svg]:size-5">
                    <span className="flex items-center gap-3 text-left">
                      <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <Plus className="size-4" />
                      </span>
                      <span className="flex flex-col gap-0.5">
                        <span className="font-semibold">Ajouter une catégorie</span>
                        <span className="text-xs font-normal text-muted-foreground">Déployer le formulaire d’ajout</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="border-t px-4 pt-4 pb-4 sm:px-5">
                    <CategoryFormCard flatRows={flatRows} />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
              <div className="w-full min-w-0">
                <CategoryTableCard flatRows={flatRows} />
              </div>
            </div>
          )}
        </div>
      </div>
    </TooltipProvider>
  )
}