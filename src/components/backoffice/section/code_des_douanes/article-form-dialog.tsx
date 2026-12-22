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
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileText } from "lucide-react"
import {
  articleSchema,
  type Article,
  type ArticleFormValues,
  type Titre,
} from "./types/code-douane-types"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  titres: Titre[]
  /** Article en cours de modification (undefined = création) */
  article?: Article
  /** Chapitre présélectionné (création depuis un chapitre, ou chapitre actuel de l'article) */
  chapitreId?: number
  sectionId?: number | null
  onSubmit: (values: ArticleFormValues) => void
}

/** Dialog d'ajout / modification d'un article (rattaché à un chapitre, lui-même dans un titre) */
export const ArticleFormDialog = ({
  open,
  onOpenChange,
  titres,
  article,
  chapitreId,
  sectionId,
  onSubmit,
}: Props) => {
  const form = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      chapitre_id: chapitreId,
      section_id: sectionId ?? null,
      numero: "",
      titre: "",
      contenu: "",
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        chapitre_id: chapitreId ?? titres.flatMap((t) => t.chapitres)[0]?.id,
        section_id: article?.section_id ?? sectionId ?? null,
        numero: article?.numero ?? "",
        titre: article?.titre ?? "",
        contenu: article?.contenu ?? "",
      })
    }
  }, [open, article, chapitreId])

  const chosenChapitreId = form.watch("chapitre_id")
  const availableSections =
    titres.flatMap((t) => t.chapitres).find((c) => c.id === chosenChapitreId)
      ?.sections ?? []
  const errors = form.formState.errors
  const titresAvecChapitres = titres.filter((t) => t.chapitres.length > 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] gap-0 overflow-hidden border border-primary/20 bg-card p-0 shadow-2xl sm:max-w-3xl">
        <DialogHeader className="border-b border-primary/15 bg-gradient-to-r from-primary/12 via-primary/5 to-transparent px-7 py-6 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-primary/15 text-primary">
              <FileText className="size-4" />
            </span>
            <div className="space-y-0.5">
              <DialogTitle className="text-base leading-none font-semibold">
                {article ? "Modifier l'article" : "Ajouter un article"}
              </DialogTitle>
              <DialogDescription className="text-sm">
                Renseignez le numéro et le contenu de l'article. L'intitulé est
                facultatif.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          id="article-form"
          onSubmit={form.handleSubmit((v) => {
            onSubmit(v)
            onOpenChange(false)
          })}
          className="grid max-h-[65vh] gap-5 overflow-y-auto bg-gradient-to-b from-background to-primary/[0.025] px-7 py-6"
        >
          <div className="grid gap-2">
            <Label htmlFor="art-chapitre">Chapitre</Label>
            <Controller
              control={form.control}
              name="chapitre_id"
              render={({ field }) => (
                <Select
                  value={field.value !== undefined ? String(field.value) : ""}
                  onValueChange={(v) => {
                    field.onChange(Number(v))
                    form.setValue("section_id", null)
                  }}
                >
                  <SelectTrigger
                    id="art-chapitre"
                    className={`h-10 w-full ${INPUT}`}
                  >
                    <SelectValue placeholder="Choisir un chapitre" />
                  </SelectTrigger>
                  <SelectContent>
                    {titresAvecChapitres.map((t) => (
                      <SelectGroup key={t.id}>
                        <SelectLabel>
                          Titre {t.numero} — {t.titre}
                        </SelectLabel>
                        {t.chapitres.map((c) => (
                          <SelectItem key={c.id} value={String(c.id)}>
                            Chapitre {c.numero} — {c.titre}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {titresAvecChapitres.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Créez d'abord un titre puis un chapitre.
              </p>
            )}
            {errors.chapitre_id && (
              <p className="text-xs text-destructive">
                {errors.chapitre_id.message}
              </p>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor="art-section">Section (facultative)</Label>
            <Controller
              control={form.control}
              name="section_id"
              render={({ field }) => (
                <Select
                  value={field.value == null ? "none" : String(field.value)}
                  onValueChange={(v) =>
                    field.onChange(v === "none" ? null : Number(v))
                  }
                >
                  <SelectTrigger
                    id="art-section"
                    className={`h-10 w-full ${INPUT}`}
                  >
                    <SelectValue placeholder="Article direct dans le chapitre" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      Aucune — article direct dans le chapitre
                    </SelectItem>
                    {availableSections.map((s) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        Section {s.numero} — {s.titre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
            <div className="grid content-start gap-2">
              <Label htmlFor="art-numero">Numéro</Label>
              <Input
                id="art-numero"
                placeholder="Ex. 5"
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
              <Label htmlFor="art-titre">
                Intitulé{" "}
                <span className="font-normal text-muted-foreground">
                  (facultatif)
                </span>
              </Label>
              <Input
                id="art-titre"
                placeholder="Ex. Territoire douanier (facultatif)"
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
            <Label htmlFor="art-contenu">Contenu</Label>
            <Textarea
              id="art-contenu"
              rows={9}
              className={INPUT}
              aria-invalid={!!errors.contenu}
              {...form.register("contenu")}
            />
            {errors.contenu && (
              <p className="text-xs text-destructive">
                {errors.contenu.message}
              </p>
            )}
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
          <Button type="submit" form="article-form" className={BTN_PRIMARY}>
            {article ? "Enregistrer" : "Ajouter"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
