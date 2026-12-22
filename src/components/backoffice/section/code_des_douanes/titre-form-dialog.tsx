import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Layers } from "lucide-react"
import {
  titreSchema,
  type Titre,
  type TitreFormValues,
} from "./types/code-douane-types"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Titre en cours de modification (undefined = création) */
  titre?: Titre
  onSubmit: (values: TitreFormValues) => void
}

const EMPTY: TitreFormValues = { numero: "", titre: "", description: "" }

/** Dialog d'ajout / modification d'un titre */
export const TitreFormDialog = ({
  open,
  onOpenChange,
  titre,
  onSubmit,
}: Props) => {
  const form = useForm<TitreFormValues>({
    resolver: zodResolver(titreSchema),
    defaultValues: EMPTY,
  })

  useEffect(() => {
    if (open) {
      form.reset(
        titre
          ? {
              numero: titre.numero,
              titre: titre.titre,
              description: titre.description,
            }
          : EMPTY
      )
    }
  }, [open, titre])

  const errors = form.formState.errors

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 bg-card p-0 sm:max-w-lg">
        <DialogHeader className="border-b px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Layers className="size-4" />
            </span>
            <div className="space-y-0.5">
              <DialogTitle className="text-base leading-none font-semibold">
                {titre ? "Modifier le titre" : "Ajouter un titre"}
              </DialogTitle>
              <DialogDescription className="text-sm">
                Un titre regroupe plusieurs chapitres du Code des douanes.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          id="titre-form"
          onSubmit={form.handleSubmit((v) => {
            onSubmit(v)
            onOpenChange(false)
          })}
          className="grid gap-5 px-6 py-6"
        >
          <div className="grid gap-2">
            <Label htmlFor="ti-numero">Numéro</Label>
            <Input
              id="ti-numero"
              placeholder="Ex. I"
              className={`h-10 ${INPUT}`}
              aria-invalid={!!errors.numero}
              {...form.register("numero")}
            />
            {errors.numero && (
              <p className="text-xs text-destructive">
                {errors.numero.message}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="ti-titre">Intitulé</Label>
            <Input
              id="ti-titre"
              placeholder="Ex. Dispositions générales"
              className={`h-10 ${INPUT}`}
              aria-invalid={!!errors.titre}
              {...form.register("titre")}
            />
            {errors.titre && (
              <p className="text-xs text-destructive">{errors.titre.message}</p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="ti-desc">Description</Label>
            <Textarea
              id="ti-desc"
              rows={3}
              placeholder="Facultatif"
              className={INPUT}
              {...form.register("description")}
            />
          </div>
        </form>

        <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:justify-end">
          <Button
            type="button"

            className={BTN_PRIMARY}
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button type="submit" form="titre-form" className={BTN_PRIMARY}>
            {titre ? "Enregistrer" : "Ajouter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
