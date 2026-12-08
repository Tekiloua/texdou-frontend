import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Plus } from "lucide-react"
import { addCategorie } from "@/api/api"
import { useQueryClient } from "@tanstack/react-query"
import {
  categorieSchema,
  slugify,
  type CategorieFormValues,
  type CategoryRow,
} from "./types/categorie-types"

// Classes partagées : champs et boutons bien visibles (tokens shadcn)
const INPUT =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"

interface CategoryFormCardProps {
  /** Liste aplatie utilisée pour peupler le select "Catégorie parente" */
  flatRows: CategoryRow[]
}

/** Carte contenant le formulaire d'ajout d'une catégorie */
export const CategoryFormCard = ({ flatRows }: CategoryFormCardProps) => {
  const queryClient = useQueryClient()

  const form = useForm<CategorieFormValues>({
    resolver: zodResolver(categorieSchema),
    defaultValues: {
      nom: "",
      slug: "",
      parent_id: null,
      description: "",
      couleur: "#0E7490",
    },
  })

  const nomValue = form.watch("nom")
  const errors = form.formState.errors

  useEffect(() => {
    if (!form.getFieldState("slug").isDirty) {
      form.setValue("slug", slugify(nomValue ?? ""))
    }
  }, [nomValue])

  async function handleAdd(values: CategorieFormValues): Promise<void> {
    try {
      await addCategorie(values)
      await queryClient.invalidateQueries({ queryKey: ["categories"] })
      form.reset()
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        form.setError("nom", { message: error.response.data.detail })
      } else {
        console.error("Erreur lors de l'ajout :", error)
      }
    }
  }

  return (
    <Card className="h-fit lg:sticky lg:top-0 lg:col-span-1">
      <CardHeader>
        <CardTitle className="text-base">Ajouter une catégorie</CardTitle>
        <CardDescription>
          Créez une catégorie, éventuellement sous une catégorie parente.
        </CardDescription>
      </CardHeader>

      <form onSubmit={form.handleSubmit(handleAdd)}>
        <CardContent className="grid gap-5">
          {/* Nom */}
          <div className="grid gap-2">
            <Label htmlFor="nom">Nom</Label>
            <Input
              id="nom"
              placeholder="Ex. Arrêté"
              className={`h-10 ${INPUT}`}
              aria-invalid={!!errors.nom}
              {...form.register("nom")}
            />
            {errors.nom ? (
              <p className="text-xs text-destructive">{errors.nom.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Ce nom est utilisé un peu partout sur votre site.
              </p>
            )}
          </div>

          {/* Slug */}
          <div className="grid gap-2">
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              placeholder="ex-arrete"
              className={`h-10 font-mono text-sm ${INPUT}`}
              aria-invalid={!!errors.slug}
              {...form.register("slug")}
            />
            {errors.slug ? (
              <p className="text-xs text-destructive">{errors.slug.message}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Généré depuis le nom, modifiable manuellement.
              </p>
            )}
          </div>

          {/* Catégorie parente */}
          <div className="grid gap-2">
            <Label htmlFor="parent">Catégorie parente</Label>
            <Controller
              control={form.control}
              name="parent_id"
              render={({ field }) => (
                <Select
                  value={
                    field.value !== null && field.value !== undefined
                      ? String(field.value)
                      : "none"
                  }
                  onValueChange={(val) =>
                    field.onChange(val === "none" ? null : Number(val))
                  }
                >
                  <SelectTrigger id="parent" className={`h-10 w-full ${INPUT}`}>
                    <SelectValue placeholder="Aucun" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucun</SelectItem>
                    {flatRows.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {"　".repeat(c.depth)}
                        {c.depth > 0 ? "↳ " : ""}
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.parent_id && (
              <p className="text-xs text-destructive">
                {errors.parent_id.message}
              </p>
            )}
          </div>

          {/* Description */}
          <div className="grid gap-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              rows={4}
              placeholder="Décrivez brièvement cette catégorie…"
              className={INPUT}
              aria-invalid={!!errors.description}
              {...form.register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          {/* Couleur */}
          <div className="grid gap-2">
            <Label htmlFor="couleur">Couleur</Label>
            <Controller
              control={form.control}
              name="couleur"
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={field.value ?? "#0E7490"}
                    onChange={field.onChange}
                    className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-solid border-foreground/30 bg-background p-1 shadow-xs"
                    aria-label="Sélectionner une couleur"
                  />
                  <Input
                    id="couleur"
                    value={field.value ?? "#0E7490"}
                    onChange={field.onChange}
                    className={`h-10 font-mono text-sm ${INPUT}`}
                  />
                </div>
              )}
            />
            {errors.couleur && (
              <p className="text-xs text-destructive">
                {errors.couleur.message}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="mt-5">
          <Button
            type="submit"
            disabled={form.formState.isSubmitting}
            className={`w-full ${BTN_PRIMARY}`}
          >
            {form.formState.isSubmitting ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Plus />
            )}
            {form.formState.isSubmitting
              ? "Ajout en cours…"
              : "Ajouter la catégorie"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}