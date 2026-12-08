import { useEffect, useMemo, useState } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import axios from "axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Card } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Search, SearchX, ArrowUpDown, Layers, Loader2 } from "lucide-react"
import { useQueryClient } from "@tanstack/react-query"
import { deleteThemes } from "@/api/api"
import {
  editThemeSchema,
  slugify,
  type BulkAction,
  type EditThemeFormValues,
  type SortDirection,
  type SortKey,
  type ThemeRow,
} from "./types/theme-types"

// Classes partagées : champs et boutons bien visibles (tokens shadcn)
const INPUT =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
const BTN_DESTRUCTIVE =
  "bg-destructive text-white shadow-xs hover:bg-destructive/90"

interface ThemeTableCardProps {
  flatRows: ThemeRow[]
}

export const ThemeTableCard = ({ flatRows }: ThemeTableCardProps) => {
  const queryClient = useQueryClient()

  // ---------- Table ----------

  const [search, setSearch] = useState<string>("")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey | null>(null)
  const [sortDir, setSortDir] = useState<SortDirection>("asc")
  const [bulkAction, setBulkAction] = useState<BulkAction>("modifier")
  const [confirmOpen, setConfirmOpen] = useState(false)

  // ---------- États modification ----------
  const [selectThemeOpen, setSelectThemeOpen] = useState(false)
  const [editThemeId, setEditThemeId] = useState<number | null>(null)
  const [editOpen, setEditOpen] = useState(false)

  const editForm = useForm<EditThemeFormValues>({
    resolver: zodResolver(editThemeSchema),
    defaultValues: {
      nom: "",
      slug: "",
      parent_id: null,
      description: "",
      couleur: "#0E7490",
    },
  })

  const editNomValue = editForm.watch("nom")
  useEffect(() => {
    if (!editForm.getFieldState("slug").isDirty) {
      editForm.setValue("slug", slugify(editNomValue ?? ""))
    }
  }, [editNomValue])

  /** Ouvre le dialog de sélection (ou directement le formulaire si 1 seul sélectionné) */
  function handleOpenEdit(): void {
    if (selectedIds.size === 0) return
    if (selectedIds.size === 1) {
      const id = [...selectedIds][0]
      openEditForm(id)
    } else {
      setSelectThemeOpen(true)
    }
  }

  /** Pré-remplit le formulaire avec les données du thème choisi */
  function openEditForm(id: number): void {
    const row = flatRows.find((t) => t.id === id)
    if (!row) return
    setEditThemeId(id)
    editForm.reset({
      nom: row.name,
      slug: row.slug,
      parent_id: null,
      description: row.description === "—" ? "" : row.description,
      couleur: row.color,
    })
    editForm.resetField("slug", { keepDirty: false })
    setSelectThemeOpen(false)
    setEditOpen(true)
  }

  async function handleEditSubmit(values: EditThemeFormValues): Promise<void> {
    if (editThemeId === null) return
    try {
      await axios.put(
        `http://192.168.123.15:8000/update-theme/${editThemeId}`,
        {
          nom: values.nom,
          slug: values.slug || slugify(values.nom),
          parent_id: values.parent_id ?? null,
          description: values.description || null,
          couleur: values.couleur || "#0E7490",
        }
      )
      await queryClient.invalidateQueries({ queryKey: ["themes"] })
      setEditOpen(false)
      setSelectedIds(new Set())
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        editForm.setError("nom", { message: error.response.data.detail })
      } else {
        console.error("Erreur lors de la modification :", error)
      }
    }
  }

  const visibleList = useMemo<ThemeRow[]>(() => {
    const q = search.trim().toLowerCase()

    let list = flatRows

    if (q) {
      list = flatRows.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.slug.toLowerCase().includes(q) ||
          t.description.toLowerCase().includes(q)
      )
    }

    if (sortKey === "name") {
      list = [...list].sort((a, b) =>
        sortDir === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name)
      )
    }

    return list
  }, [flatRows, search, sortKey, sortDir])

  const selectedInView = visibleList.filter((t) => selectedIds.has(t.id)).length
  const allVisibleSelected: boolean =
    visibleList.length > 0 && selectedInView === visibleList.length
  const someVisibleSelected = selectedInView > 0 && !allVisibleSelected
  const editErrors = editForm.formState.errors

  function toggleSort(key: SortKey): void {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(key)
      setSortDir("asc")
    }
  }

  function toggleSelectAll(): void {
    setSelectedIds(() => {
      if (allVisibleSelected) return new Set()
      return new Set(visibleList.map((t) => t.id))
    })
  }

  function toggleSelectOne(id: number): void {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleApplyBulk(): void {
    if (selectedIds.size === 0) return
    if (bulkAction === "modifier") {
      handleOpenEdit()
    } else if (bulkAction === "supprimer") {
      setConfirmOpen(true)
    }
  }

  async function executeDelete(): Promise<void> {
    try {
      await deleteThemes([...selectedIds])
      await queryClient.invalidateQueries({ queryKey: ["themes"] })
      setSelectedIds(new Set())
    } catch (error) {
      console.error("Erreur lors de la suppression :", error)
    }
  }

  return (
    <>
      {/* Liste des thèmes */}
      <Card className="gap-0 overflow-hidden py-0 lg:col-span-2">
        {/* Barre d'outils : recherche + actions groupées */}
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher des thèmes…"
              className={`h-9 pl-9 ${INPUT}`}
            />
          </div>

          <Select
            value={bulkAction}
            onValueChange={(value) => setBulkAction(value as BulkAction)}
          >
            <SelectTrigger className={`h-9 w-40 ${INPUT}`}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="modifier">Modifier</SelectItem>
              <SelectItem value="supprimer">Supprimer</SelectItem>
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            className={`h-9 ${
              bulkAction === "supprimer" && selectedIds.size > 0
                ? BTN_DESTRUCTIVE
                : BTN_OUTLINE
            }`}
            onClick={handleApplyBulk}
            disabled={selectedIds.size === 0}
          >
            Appliquer
            {selectedIds.size > 0 && ` (${selectedIds.size})`}
          </Button>
        </div>

        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-12 pl-4">
                  <Checkbox
                    className="border-foreground/40 shadow-xs"
                    checked={
                      allVisibleSelected
                        ? true
                        : someVisibleSelected
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={toggleSelectAll}
                    aria-label="Tout sélectionner"
                  />
                </TableHead>
                <TableHead>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
                    onClick={() => toggleSort("name")}
                  >
                    Nom <ArrowUpDown className="size-3.5" />
                  </button>
                </TableHead>
                <TableHead className="hidden md:table-cell">
                  Description
                </TableHead>
                <TableHead className="hidden pr-4 sm:table-cell">Slug</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleList.map((t) => (
                <TableRow
                  key={t.id}
                  data-state={selectedIds.has(t.id) ? "selected" : undefined}
                >
                  <TableCell className="pl-4">
                    <Checkbox
                      className="border-foreground/40 shadow-xs"
                      checked={selectedIds.has(t.id)}
                      onCheckedChange={() => toggleSelectOne(t.id)}
                      aria-label={`Sélectionner ${t.name}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex items-center gap-2"
                      style={{ paddingLeft: (t.depth || 0) * 20 }}
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-border"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="font-medium">{t.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden max-w-xs truncate text-sm text-muted-foreground md:table-cell">
                    {t.description}
                  </TableCell>
                  <TableCell className="hidden pr-4 sm:table-cell">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                      {t.slug}
                    </code>
                  </TableCell>
                </TableRow>
              ))}
              {visibleList.length === 0 && (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4}>
                    <div className="flex flex-col items-center gap-2 py-12 text-center">
                      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <SearchX className="size-5" />
                      </div>
                      <p className="text-sm font-medium">Aucun thème</p>
                      <p className="text-sm text-muted-foreground">
                        Aucun thème ne correspond à votre recherche.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Confirmation de suppression */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Vous allez supprimer{" "}
              <strong className="text-foreground">
                {selectedIds.size} thème{selectedIds.size > 1 ? "s" : ""}
              </strong>
              . Cette action est irréversible et supprimera également tous les
              sous-thèmes associés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className={BTN_OUTLINE}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction className={BTN_DESTRUCTIVE} onClick={executeDelete}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Choix du thème à modifier (si plusieurs sélectionnés) */}
      <Dialog open={selectThemeOpen} onOpenChange={setSelectThemeOpen}>
        <DialogContent className="gap-0 bg-card p-0 sm:max-w-md">
          <DialogHeader className="border-b px-6 py-5 text-left">
            <DialogTitle className="text-base font-semibold">
              Quel thème voulez-vous modifier ?
            </DialogTitle>
            <DialogDescription>
              Vous avez sélectionné {selectedIds.size} thèmes. Choisissez celui
              à modifier.
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[50vh] gap-2 overflow-y-auto px-6 py-5">
            {flatRows
              .filter((t) => selectedIds.has(t.id))
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => openEditForm(t.id)}
                  className="flex items-center gap-3 rounded-lg border border-solid border-foreground/20 bg-background px-4 py-2.5 text-left text-sm transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full ring-1 ring-border"
                    style={{ backgroundColor: t.color }}
                  />
                  <span className="font-medium">{t.name}</span>
                  <code className="ml-auto text-xs text-muted-foreground">
                    {t.slug}
                  </code>
                </button>
              ))}
          </div>
          <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className={BTN_OUTLINE}
              onClick={() => setSelectThemeOpen(false)}
            >
              Annuler
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Formulaire de modification */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="gap-0 bg-card p-0 sm:max-w-lg">
          <DialogHeader className="border-b px-6 py-5 text-left">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Layers className="size-4" />
              </span>
              <div className="space-y-0.5">
                <DialogTitle className="text-base leading-none font-semibold">
                  Modifier le thème
                </DialogTitle>
                <DialogDescription className="text-sm">
                  Modifiez les attributs du thème puis enregistrez.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            id="edit-theme-form"
            onSubmit={editForm.handleSubmit(handleEditSubmit)}
            className="grid max-h-[60vh] gap-5 overflow-y-auto px-6 py-6"
          >
            <div className="grid gap-2">
              <Label htmlFor="edit-nom">Nom</Label>
              <Input
                id="edit-nom"
                placeholder="Ex. Procédure de dédouanement"
                className={`h-10 ${INPUT}`}
                aria-invalid={!!editErrors.nom}
                {...editForm.register("nom")}
              />
              {editErrors.nom && (
                <p className="text-xs text-destructive">
                  {editErrors.nom.message}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-slug">Slug</Label>
              <Input
                id="edit-slug"
                placeholder="ex-procedure-dedouanement"
                className={`h-10 font-mono text-sm ${INPUT}`}
                aria-invalid={!!editErrors.slug}
                {...editForm.register("slug")}
              />
              {editErrors.slug && (
                <p className="text-xs text-destructive">
                  {editErrors.slug.message}
                </p>
              )}
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-parent">Thème parent</Label>
              <Controller
                control={editForm.control}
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
                    <SelectTrigger
                      id="edit-parent"
                      className={`h-10 w-full ${INPUT}`}
                    >
                      <SelectValue placeholder="Aucun" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Aucun</SelectItem>
                      {flatRows
                        .filter((t) => t.id !== editThemeId)
                        .map((t) => (
                          <SelectItem key={t.id} value={String(t.id)}>
                            {"　".repeat(t.depth)}
                            {t.depth > 0 ? "↳ " : ""}
                            {t.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                rows={3}
                placeholder="Décrivez brièvement ce thème…"
                className={INPUT}
                {...editForm.register("description")}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="edit-couleur">Couleur</Label>
              <Controller
                control={editForm.control}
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
                      id="edit-couleur"
                      value={field.value ?? "#0E7490"}
                      onChange={field.onChange}
                      className={`h-10 font-mono text-sm ${INPUT}`}
                    />
                  </div>
                )}
              />
            </div>
          </form>

          <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:justify-end">
            <Button
              type="button"
              variant="outline"
              className={BTN_OUTLINE}
              onClick={() => setEditOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              form="edit-theme-form"
              disabled={editForm.formState.isSubmitting}
              className={BTN_PRIMARY}
            >
              {editForm.formState.isSubmitting && (
                <Loader2 className="animate-spin" />
              )}
              {editForm.formState.isSubmitting
                ? "Enregistrement…"
                : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}