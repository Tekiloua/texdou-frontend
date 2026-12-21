import { useMemo, useState } from "react"
import type { FormEvent } from "react"
import axios from "axios"
import { useQueryClient } from "@tanstack/react-query"
import { Pencil, Search, SearchX, Trash2, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { slugify } from "@/hooks/slugify"
import {
  deleteCategories, deleteStatuts, deleteThemes,
  updateCategorie, updateStatut, updateTheme,
} from "@/api/api"

type Kind = "categorie" | "statut" | "theme"
interface Row {
  id: number
  name: string
  slug: string
  description: string
  color: string
  depth: number
  parentId: number | null
  textesConcernes: number
}

const CONFIG = {
  categorie: { singular: "catégorie", plural: "catégories", key: "categories", remove: deleteCategories, update: updateCategorie },
  statut: { singular: "statut", plural: "statuts", key: "statuts", remove: deleteStatuts, update: updateStatut },
  theme: { singular: "thème", plural: "thèmes", key: "themes", remove: deleteThemes, update: updateTheme },
} as const

export function TaxonomyTable({ kind, flatRows }: { kind: Kind; flatRows: Row[] }) {
  const config = CONFIG[kind]
  const queryClient = useQueryClient()
  const [search, setSearch] = useState("")
  const [editing, setEditing] = useState<Row | null>(null)
  const [removing, setRemoving] = useState<Row | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState("")
  const [nom, setNom] = useState("")
  const [slug, setSlug] = useState("")
  const [description, setDescription] = useState("")
  const [couleur, setCouleur] = useState("#0E7490")
  const [parentId, setParentId] = useState<string>("none")

  const visible = useMemo(() => {
    const q = search.toLocaleLowerCase().trim()
    return flatRows.filter(row =>
      !q || [row.name, row.slug, row.description].some(v => v.toLocaleLowerCase().includes(q))
    )
  }, [flatRows, search])

  // Empêcher aussi la suppression d'un parent possédant des enfants.
  const hasChildren = (id: number) => flatRows.some(r => r.parentId === id)

  function openEdit(row: Row) {
    setEditing(row)
    setError("")
    setNom(row.name)
    setSlug(row.slug)
    setDescription(row.description === "—" ? "" : row.description)
    setCouleur(row.color)
    setParentId(row.parentId == null ? "none" : String(row.parentId))
  }

  // Ne pas afficher les descendants comme parents possibles (évite une boucle).
  function isDescendant(candidateId: number, ancestorId: number): boolean {
    const visited = new Set<number>()
    let current: number | null = candidateId
    while (current != null && !visited.has(current)) {
      if (current === ancestorId) return true
      visited.add(current)
      current = flatRows.find(r => r.id === current)?.parentId ?? null
    }
    return false
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || !nom.trim()) return
    setSaving(true)
    setError("")
    try {
      await config.update(editing.id, {
        nom: nom.trim(), slug: slug.trim() || slugify(nom.trim()),
        description: description.trim() || null, couleur,
        parent_id: parentId === "none" ? null : Number(parentId),
      })
      await queryClient.invalidateQueries({ queryKey: [config.key] })
      setEditing(null)
    } catch (err) {
      setError(axios.isAxiosError(err) ? String(err.response?.data?.detail ?? err.message) : "Enregistrement impossible.")
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!removing || removing.textesConcernes > 0 || hasChildren(removing.id)) return
    setDeleting(true)
    setError("")
    try {
      await config.remove([removing.id])
      await queryClient.invalidateQueries({ queryKey: [config.key] })
      setRemoving(null)
    } catch (err) {
      setError(axios.isAxiosError(err) ? String(err.response?.data?.detail ?? err.message) : "Suppression impossible.")
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      <Card className="w-full min-w-0 gap-0 overflow-hidden py-0">
        <div className="border-b p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-9 border-foreground/30 pl-9" value={search}
              onChange={e => setSearch(e.target.value)} placeholder={`Rechercher des ${config.plural}…`} />
          </div>
        </div>
        <div className="max-h-[60vh] overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-muted">
              <TableRow>
                <TableHead>Nom</TableHead>
                <TableHead className="hidden md:table-cell">Description</TableHead>
                <TableHead className="hidden sm:table-cell">Slug</TableHead>
                <TableHead className="text-center">Textes concernés</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.map(row => {
                const used = row.textesConcernes > 0
                const child = hasChildren(row.id)
                const reason = used
                  ? `${row.textesConcernes} texte(s) douanier(s) associé(s) : suppression interdite.`
                  : child ? "Cet élément possède des sous-éléments : suppression interdite." : "Supprimer"
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <div className="flex items-center gap-2" style={{paddingLeft: row.depth * 14}}>
                        <span className="size-2.5 shrink-0 rounded-full border" style={{backgroundColor: row.color}} />
                        <span className="font-medium">{row.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden max-w-52 truncate text-muted-foreground md:table-cell">{row.description}</TableCell>
                    <TableCell className="hidden sm:table-cell"><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{row.slug}</code></TableCell>
                    <TableCell className="text-center">
                      <span className={`inline-flex min-w-8 justify-center rounded-md border px-2 py-0.5 text-xs font-semibold ${used ? "border-primary/30 bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                        {row.textesConcernes}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button type="button" variant="outline" size="sm" className="gap-1.5 border-foreground/30"
                          onClick={() => openEdit(row)}><Pencil className="size-3.5" /> Modifier</Button>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span tabIndex={used || child ? 0 : undefined}>
                              <Button type="button" variant="destructive" size="sm" className="gap-1.5"
                                disabled={used || child} onClick={() => { setError(""); setRemoving(row) }}>
                                <Trash2 className="size-3.5" /> Supprimer
                              </Button>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top">{reason}</TooltipContent>
                        </Tooltip>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
              {visible.length === 0 && <TableRow><TableCell colSpan={5}>
                <div className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                  <SearchX className="size-4" /> Aucun résultat.
                </div>
              </TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      </Card>

      <Dialog open={editing !== null} onOpenChange={open => !open && !saving && setEditing(null)}>
        <DialogContent className="max-h-[90vh] gap-0 overflow-y-auto bg-card p-0 sm:max-w-[460px]">
          <DialogHeader className="gap-1.5 border-b px-5 py-4 text-left sm:text-left">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Pencil className="size-4" aria-hidden="true" />
              </span>
              <div className="space-y-0.5">
                <DialogTitle className="text-base leading-none font-semibold">
                  Modifier {config.singular}
                </DialogTitle>
                <DialogDescription className="text-sm">
                  Modifiez les informations de cet élément.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form id="taxonomy-edit-form" className="grid gap-4 px-5 py-5" onSubmit={saveEdit}>
            <div className="grid gap-2">
              <Label htmlFor="taxonomy-name">Nom <span className="text-destructive">*</span></Label>
              <Input id="taxonomy-name" value={nom} onChange={e => setNom(e.target.value)} required
                autoFocus placeholder={`Nom du ${config.singular}`}
                className="h-10 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25" />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="taxonomy-slug">Identifiant (slug)</Label>
              <Input id="taxonomy-slug" value={slug} onChange={e => setSlug(e.target.value)} placeholder="exemple-de-slug"
                className="h-10 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25" />
              <p className="text-xs text-muted-foreground">Généré depuis le nom si ce champ est vide.</p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="taxonomy-description">Description</Label>
              <Textarea id="taxonomy-description" value={description} onChange={e => setDescription(e.target.value)}
                placeholder="Description facultative…" rows={2}
                className="min-h-16 resize-y border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25" />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="taxonomy-parent">Élément parent</Label>
              <select id="taxonomy-parent" value={parentId} onChange={e => setParentId(e.target.value)}
                className="h-10 w-full rounded-md border border-solid border-foreground/30 bg-background px-3 text-sm text-foreground shadow-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/25">
                <option value="none">Aucun — niveau principal</option>
                {flatRows.filter(r => editing && !isDescendant(r.id, editing.id)).map(r =>
                  <option key={r.id} value={String(r.id)}>{"　".repeat(r.depth)}{r.name}</option>)}
              </select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="taxonomy-color">Couleur</Label>
              <div className="flex items-center gap-3">
                <input aria-label="Choisir la couleur" type="color" value={/^#[0-9a-fA-F]{6}$/.test(couleur) ? couleur : "#0E7490"}
                  onChange={e => setCouleur(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-foreground/30 bg-background p-1" />
                <Input id="taxonomy-color" value={couleur} onChange={e => setCouleur(e.target.value)} placeholder="#0E7490"
                  className="h-10 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25" />
              </div>
            </div>

            {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}
          </form>

          <DialogFooter className="border-t bg-muted/40 px-5 py-4 sm:justify-end">
            <Button type="button" variant="outline" disabled={saving} onClick={() => setEditing(null)}
              className="border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground">Annuler</Button>
            <Button type="submit" form="taxonomy-edit-form" disabled={saving || !nom.trim()}
              className="bg-primary text-primary-foreground shadow-xs hover:bg-primary/90">
              {saving && <Loader2 className="size-4 animate-spin" />}
              {saving ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={removing !== null} onOpenChange={open => !open && !deleting && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Supprimer « {removing?.name} » ?</AlertDialogTitle>
            <AlertDialogDescription>Cette suppression est définitive. Les textes douaniers ne seront pas modifiés.</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting} onClick={event => { event.preventDefault(); void confirmDelete() }}>
              {deleting ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
