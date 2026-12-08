import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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
import {
  Search,
  SearchX,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react"
import { deleteStatuts } from "@/api/api"
import { useQueryClient } from "@tanstack/react-query"
import type {
  BulkAction,
  SortDirection,
  SortKey,
  StatutRow,
} from "./types/statut-types"

// Classes partagées : champs et boutons bien visibles (tokens shadcn)
const INPUT =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
const BTN_DESTRUCTIVE =
  "bg-destructive text-white shadow-xs hover:bg-destructive/90"

interface StatutTableProps {
  flatRows: StatutRow[]
}

/** Table des statuts : recherche, tri, sélection multiple et suppression groupée */
export function StatutTable({ flatRows }: StatutTableProps) {
  const queryClient = useQueryClient()

  const [search, setSearch] = useState<string>("")
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [sortKey, setSortKey] = useState<SortKey | null>(null)
  const [sortDir, setSortDir] = useState<SortDirection>("asc")
  const [bulkAction, setBulkAction] = useState<BulkAction>("modifier")
  const [confirmOpen, setConfirmOpen] = useState(false)

  const visibleList = useMemo<StatutRow[]>(() => {
    const q = search.trim().toLowerCase()

    let list = flatRows

    if (q) {
      list = flatRows.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.slug.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q)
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

  const selectedInView = visibleList.filter((c) => selectedIds.has(c.id)).length
  const allVisibleSelected: boolean =
    visibleList.length > 0 && selectedInView === visibleList.length
  const someVisibleSelected = selectedInView > 0 && !allVisibleSelected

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
      return new Set(visibleList.map((c) => c.id))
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

  /** Ouvre le dialog de confirmation si l'action est "supprimer" */
  function handleApplyBulk(): void {
    if (bulkAction !== "supprimer" || selectedIds.size === 0) return
    setConfirmOpen(true)
  }

  /** Exécute la suppression après confirmation */
  async function executeDelete(): Promise<void> {
    try {
      await deleteStatuts([...selectedIds])
      await queryClient.invalidateQueries({ queryKey: ["statuts"] })
      setSelectedIds(new Set())
    } catch (error) {
      console.error("Erreur lors de la suppression :", error)
    }
  }

  return (
    <>
      <Card className="gap-0 overflow-hidden py-0 lg:col-span-2">
        {/* Barre d'outils : recherche + actions groupées */}
        <div className="flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher des statuts…"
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

          {/* Pagination (à brancher quand l'API sera paginée) */}
          <div className="ml-auto flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={`size-8 ${BTN_OUTLINE}`}
              aria-label="Page précédente"
              disabled
            >
              <ChevronLeft />
            </Button>
            <span className="px-1 text-xs text-muted-foreground">
              Page 1 sur 1
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className={`size-8 ${BTN_OUTLINE}`}
              aria-label="Page suivante"
              disabled
            >
              <ChevronRight />
            </Button>
          </div>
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
              {visibleList.map((c) => (
                <TableRow
                  key={c.id}
                  data-state={selectedIds.has(c.id) ? "selected" : undefined}
                >
                  <TableCell className="pl-4">
                    <Checkbox
                      className="border-foreground/40 shadow-xs"
                      checked={selectedIds.has(c.id)}
                      onCheckedChange={() => toggleSelectOne(c.id)}
                      aria-label={`Sélectionner ${c.name}`}
                    />
                  </TableCell>
                  <TableCell>
                    <div
                      className="flex items-center gap-2"
                      style={{ paddingLeft: (c.depth || 0) * 20 }}
                    >
                      <span
                        className="size-2.5 shrink-0 rounded-full ring-1 ring-border"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="font-medium">{c.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden max-w-xs truncate text-sm text-muted-foreground md:table-cell">
                    {c.description}
                  </TableCell>
                  <TableCell className="hidden pr-4 sm:table-cell">
                    <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
                      {c.slug}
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
                      <p className="text-sm font-medium">Aucun statut</p>
                      <p className="text-sm text-muted-foreground">
                        Aucun statut ne correspond à votre recherche.
                      </p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* Dialog de confirmation de suppression */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmer la suppression</AlertDialogTitle>
            <AlertDialogDescription>
              Vous allez supprimer{" "}
              <strong className="text-foreground">
                {selectedIds.size} statut{selectedIds.size > 1 ? "s" : ""}
              </strong>
              . Cette action est irréversible et supprimera également toutes
              les sous-statuts associés.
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
    </>
  )
}