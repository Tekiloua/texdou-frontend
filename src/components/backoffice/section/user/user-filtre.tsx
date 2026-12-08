import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, Trash2 } from "lucide-react"
import { useUserStore } from "./store/user-store"
import type { RoleFilter } from "./types/user-types"

// ─── Barre d'outils de la table : recherche nom/numéro + rôle + suppression
//     groupée (visible seulement s'il y a une sélection) ─────────────────────

export function UserFiltre({ onDeleteClick }: { onDeleteClick: () => void }) {
  const search = useUserStore((s) => s.search)
  const setSearch = useUserStore((s) => s.setSearch)
  const roleFilter = useUserStore((s) => s.roleFilter)
  const setRoleFilter = useUserStore((s) => s.setRoleFilter)
  const selectedCount = useUserStore((s) => s.selectedIds.size)

  return (
    <div className="flex flex-wrap items-center gap-2 border-b p-3">
      <div className="relative min-w-52 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher par nom ou matricule…"
          className="h-9 pl-9 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
        />
      </div>

      <Select
        value={roleFilter}
        onValueChange={(v) => setRoleFilter(v as RoleFilter)}
      >
        <SelectTrigger className="h-9 w-44 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25">
          <SelectValue placeholder="Rôle" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les rôles</SelectItem>
          <SelectItem value="normal">Normal</SelectItem>
          <SelectItem value="expert">Expert</SelectItem>
          <SelectItem value="admin">Administrateur</SelectItem>
        </SelectContent>
      </Select>

      {selectedCount > 0 && (
        <Button type="button" variant="destructive" onClick={onDeleteClick}>
          <Trash2 />
          Supprimer ({selectedCount})
        </Button>
      )}
    </div>
  )
}