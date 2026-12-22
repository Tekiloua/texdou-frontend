import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { BookOpen } from "lucide-react"
import {
  chapitreSchema,
  type Chapitre,
  type ChapitreFormValues,
  type Titre,
} from "./types/code-douane-types"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  titres: Titre[]
  /** Chapitre en cours de modification (undefined = création) */
  chapitre?: Chapitre
  /** Titre présélectionné (création depuis un titre, ou titre actuel du chapitre) */
  titreId?: number
  onSubmit: (values: ChapitreFormValues) => void
}

/** Dialog d'ajout / modification d'un chapitre (rattaché à un titre) */
export const ChapitreFormDialog = ({
  open,
  onOpenChange,
  titres,
  chapitre,
  titreId,
  onSubmit,
}: Props) => {
  const form = useForm<ChapitreFormValues>({
    resolver: zodResolver(chapitreSchema),
    defaultValues: {
      titre_id: titreId,
      numero: "",
      titre: "",
      description: "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        titre_id: titreId ?? titres[0]?.id,
        numero: chapitre?.numero ?? "",
        titre: chapitre?.titre ?? "",
        description: chapitre?.description ?? "",
      })
    }
  }, [open, chapitre, titreId])

  const errors = form.formState.errors

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden border border-primary/20 bg-card p-0 shadow-2xl sm:max-w-2xl">
        <DialogHeader className="border-b border-primary/15 bg-gradient-to-r from-primary/12 via-primary/5 to-transparent px-7 py-6 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/15 text-primary">
              <BookOpen className="size-4" />
            </span>
            <div className="space-y-0.5">
              <DialogTitle className="text-base leading-none font-semibold">
                {chapitre ? "Modifier le chapitre" : "Ajouter un chapitre"}
              </DialogTitle>
              <DialogDescription className="text-sm">
                Un chapitre appartient à un titre et regroupe plusieurs
                articles.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          id="chapitre-form"
          onSubmit={form.handleSubmit((v) => {
            onSubmit(v)
            onOpenChange(false)
          })}
          className="grid max-h-[60vh] gap-5 overflow-y-auto bg-gradient-to-b from-background to-primary/[0.025] px-7 py-6"
        >
          <div className="grid gap-2">
            <Label htmlFor="ch-titre-parent">Titre</Label>
            <Controller
              control={form.control}
              name="titre_id"
              render={({ field }) => (
                <Select
                  value={field.value !== undefined ? String(field.value) : ""}
                  onValueChange={(v) => field.onChange(Number(v))}
                >
                  <SelectTrigger
                    id="ch-titre-parent"
                    className={`h-10 w-full ${INPUT}`}
                  >
                    <SelectValue placeholder="Choisir un titre" />
                  </SelectTrigger>
                  <SelectContent>
                    {titres.map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        Titre {t.numero} — {t.titre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.titre_id && (
              <p className="text-xs text-destructive">
                {errors.titre_id.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <div className="grid content-start gap-2">
              <Label htmlFor="ch-numero">Numéro</Label>
              <Input
                id="ch-numero"
                placeholder="Ex. III"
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

            <div className="grid content-start gap-2">
              <Label htmlFor="ch-titre">Intitulé</Label>
              <Input
                id="ch-titre"
                placeholder="Ex. Champ d'application"
                className={`h-10 ${INPUT}`}
                aria-invalid={!!errors.titre}
                {...form.register("titre")}
              />
              {errors.titre && (
                <p className="text-xs text-destructive">
                  {errors.titre.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="ch-desc">Description</Label>
            <Textarea
              id="ch-desc"
              rows={3}
              placeholder="Facultatif"
              className={INPUT}
              {...form.register("description")}
            />
          </div>
        </form>

        <DialogFooter className="border-t border-primary/15 bg-primary/[0.06] px-7 py-4 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className={BTN_OUTLINE}
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button type="submit" form="chapitre-form" className={BTN_PRIMARY}>
            {chapitre ? "Enregistrer" : "Ajouter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
