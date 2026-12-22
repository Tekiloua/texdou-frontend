import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Layers3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"
import {
  sectionSchema,
  type SectionDouane,
  type SectionFormValues,
  type Titre,
} from "./types/code-douane-types"

interface Props {
  open: boolean
  onOpenChange: (v: boolean) => void
  titres: Titre[]
  section?: SectionDouane
  chapitreId?: number
  onSubmit: (v: SectionFormValues) => void
}

export const SectionFormDialog = ({
  open,
  onOpenChange,
  titres,
  section,
  chapitreId,
  onSubmit,
}: Props) => {
  const form = useForm<SectionFormValues>({
    resolver: zodResolver(sectionSchema),
    defaultValues: {
      chapitre_id: chapitreId,
      numero: "",
      titre: "",
      description: "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        chapitre_id:
          section?.chapitre_id ??
          chapitreId ??
          titres.flatMap((t) => t.chapitres)[0]?.id,
        numero: section?.numero ?? "",
        titre: section?.titre ?? "",
        description: section?.description ?? "",
      })
    }
  }, [open, section, chapitreId, titres, form])

  const errors = form.formState.errors

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden border border-primary/20 bg-card p-0 shadow-2xl sm:max-w-2xl">
        <DialogHeader className="border-b border-primary/15 bg-gradient-to-r from-primary/12 via-primary/5 to-transparent px-7 py-6 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/15 text-primary">
              <Layers3 className="size-4" />
            </span>
            <div className="space-y-1">
              <DialogTitle className="text-base leading-none font-semibold">
                {section ? "Modifier la section" : "Ajouter une section"}
              </DialogTitle>
              <DialogDescription className="text-sm">
                Une section est facultative dans un chapitre et peut contenir
                plusieurs articles.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          id="section-form"
          className="grid max-h-[60vh] gap-5 overflow-y-auto bg-gradient-to-b from-background to-primary/[0.025] px-7 py-6"
          onSubmit={form.handleSubmit((v) => {
            onSubmit(v)
            onOpenChange(false)
          })}
        >
          <div className="grid gap-2">
            <Label htmlFor="section-chapitre">Chapitre parent</Label>
            <Select
              value={
                form.watch("chapitre_id") != null
                  ? String(form.watch("chapitre_id"))
                  : ""
              }
              onValueChange={(v) =>
                form.setValue("chapitre_id", Number(v), {
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger
                id="section-chapitre"
                className={`h-10 w-full ${INPUT}`}
              >
                <SelectValue placeholder="Choisir un chapitre" />
              </SelectTrigger>
              <SelectContent>
                {titres.flatMap((t) =>
                  t.chapitres.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      Titre {t.numero} / Chapitre {c.numero} — {c.titre}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            {errors.chapitre_id && (
              <p className="text-xs text-destructive">
                {errors.chapitre_id.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <div className="grid content-start gap-2">
              <Label htmlFor="section-numero">Numéro</Label>
              <Input
                id="section-numero"
                className={`h-10 ${INPUT}`}
                placeholder="Ex. 1"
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
              <Label htmlFor="section-titre">Intitulé</Label>
              <Input
                id="section-titre"
                className={`h-10 ${INPUT}`}
                placeholder="Ex. Déclaration en douane"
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
            <Label htmlFor="section-description">
              Description{" "}
              <span className="font-normal text-muted-foreground">
                (facultative)
              </span>
            </Label>
            <Textarea
              id="section-description"
              rows={4}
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
          <Button form="section-form" type="submit" className={BTN_PRIMARY}>
            {section ? "Enregistrer" : "Ajouter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
