import { useMemo, useState } from "react"
import { llmQuotaApi } from "@/api/llm-quota"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  addUserRequest,
  deleteUsersRequest,
  fetchUsers,
  updateUserRequest,
} from "@/api/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@/components/ui/alert-dialog"
import {
  Pencil,
  Loader2,
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  SearchX,
  UserX,
} from "lucide-react"
import { UserHeader } from "./user-header"
import { UserFiltre } from "./user-filtre"
import { useUserStore } from "./store/user-store"
import {
  EMPTY_FORM,
  ROLE_LABELS,
  type UserFormValues,
  type UserRole,
} from "./types/user-types"

// ─── Rôles : variantes de Badge shadcn (plus de classes de couleur en dur) ───

const ROLE_VARIANT: Record<UserRole, "default" | "secondary" | "outline"> = {
  admin: "default",
  expert: "secondary",
  normal: "outline",
}

const ROLE_ICON: Record<UserRole, React.ReactNode> = {
  normal: <ShieldQuestion />,
  expert: <ShieldAlert />,
  admin: <ShieldCheck />,
}

function RoleBadge({ role }: { role: UserRole }) {
  return (
    <Badge variant={ROLE_VARIANT[role]} className="gap-1 [&>svg]:size-3">
      {ROLE_ICON[role]}
      {ROLE_LABELS[role]}
    </Badge>
  )
}

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description?: string
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground [&>svg]:size-5">
        {icon}
      </div>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && (
        <p className="max-w-sm text-sm text-muted-foreground">{description}</p>
      )}
    </div>
  )
}

function TableSkeleton() {
  return (
    <div className="divide-y">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="size-4" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  )
}

// ─── Réinitialisation manuelle du quota LLM (permission page:users) ───────
function UserQuotaPanel() {
  const client = useQueryClient()
  const [target, setTarget] = useState<number | "all" | null>(null)
  const { data: quotas = [], isError } = useQuery({ queryKey: ["llm-quota-users"], queryFn: llmQuotaApi.users })
  const reset = useMutation({
    mutationFn: (value: number | "all") => llmQuotaApi.reset(value === "all" ? { all_users: true } : { user_id: value }),
    onSuccess: () => {
      setTarget(null)
      client.invalidateQueries({ queryKey: ["llm-quota-users"] })
      client.invalidateQueries({ queryKey: ["llm-quota-me"] })
    },
  })
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div><p className="text-sm font-semibold">Consommation LLM</p><p className="text-xs text-muted-foreground">Réinitialisation manuelle des compteurs individuels.</p></div>
        <Button type="button" variant="outline" size="sm" disabled={quotas.length === 0} onClick={() => setTarget("all")}>Tout réinitialiser</Button>
      </div>
      {isError && <p role="alert" className="text-xs text-destructive">Impossible de charger les consommations.</p>}
      <div className="max-h-52 overflow-auto divide-y rounded-md border">
        {quotas.map((u) => (
          <div key={u.user_id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
            <span className="min-w-0 truncate">{u.username || u.numero} ({u.numero}) · {u.tokens_used.toLocaleString("fr-FR")} tokens</span>
            <Button type="button" variant="outline" size="sm" onClick={() => setTarget(u.user_id)}>Réinitialiser</Button>
          </div>
        ))}
      </div>
      {reset.isError && <p role="alert" className="text-xs text-destructive">Échec de la réinitialisation.</p>}
      <AlertDialog open={target !== null} onOpenChange={(open) => { if (!open) setTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Confirmer la réinitialisation ?</AlertDialogTitle><AlertDialogDescription>Le compteur {target === "all" ? "de tous les utilisateurs" : "de cet utilisateur"} sera remis à zéro. L'historique reste conservé.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <Button type="button" disabled={reset.isPending} onClick={() => { if (target !== null) reset.mutate(target) }}>Confirmer</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

// ─── Composant principal ──────────────────────────────────────────────────────

export const Users = () => {
  const queryClient = useQueryClient()

  const {
    data: users,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
  })

  const search = useUserStore((s) => s.search)
  const roleFilter = useUserStore((s) => s.roleFilter)
  const selectedIds = useUserStore((s) => s.selectedIds)
  const toggleSelected = useUserStore((s) => s.toggleSelected)
  const clearSelection = useUserStore((s) => s.clearSelection)

  const editingUser = useUserStore((s) => s.editingUser)
  const closeFormDialog = useUserStore((s) => s.closeFormDialog)
  const setFormError = useUserStore((s) => s.setFormError)
  const openEditDialog = useUserStore((s) => s.openEditDialog)

  const deleteConfirmOpen = useUserStore((s) => s.deleteConfirmOpen)
  const setDeleteConfirmOpen = useUserStore((s) => s.setDeleteConfirmOpen)

  const filteredUsers = useMemo(() => {
    if (!users) return []
    const term = search.trim().toLowerCase()
    return users.filter((u) => {
      const matchesSearch =
        term.length === 0 ||
        (u.username ?? "").toLowerCase().includes(term) ||
        String(u.numero).toLowerCase().includes(term)
      const matchesRole = roleFilter === "all" || u.role === roleFilter
      return matchesSearch && matchesRole
    })
  }, [users, search, roleFilter])

  const invalidateUsers = () =>
    queryClient.invalidateQueries({ queryKey: ["users"] })

  const addMutation = useMutation({
    mutationFn: addUserRequest,
    onSuccess: () => {
      invalidateUsers()
      closeFormDialog()
    },
    onError: (err: any) => {
      setFormError(
        err?.response?.data?.detail ?? "Impossible de créer l'utilisateur."
      )
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number
      data: Parameters<typeof updateUserRequest>[1]
    }) => updateUserRequest(id, data),
    onSuccess: () => {
      invalidateUsers()
      closeFormDialog()
    },
    onError: (err: any) => {
      setFormError(
        err?.response?.data?.detail ?? "Impossible de modifier l'utilisateur."
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (ids: number[]) => deleteUsersRequest(ids),
    onSuccess: () => {
      invalidateUsers()
      clearSelection()
      setDeleteConfirmOpen(false)
    },
  })

  const initialValues: UserFormValues = useMemo(() => {
    if (!editingUser) return EMPTY_FORM
    return {
      username: editingUser.username ?? "",
      numero: String(editingUser.numero),
      password: "",
      role: editingUser.role,
    }
  }, [editingUser])

  const handleSubmit = (values: UserFormValues) => {
    if (editingUser) {
      updateMutation.mutate({
        id: editingUser.id,
        data: {
          username: values.username || null,
          numero: Number(values.numero),
          role: values.role,
          ...(values.password ? { password: values.password } : {}),
        },
      })
    } else {
      addMutation.mutate({
        username: values.username || null,
        numero: Number(values.numero),
        password: values.password,
        role: values.role,
      })
    }
  }

  const isPending = addMutation.isPending || updateMutation.isPending
  const selectedCount = selectedIds.size

  return (
    <div className="flex h-full flex-col gap-6 bg-background p-6 sm:p-8">
      <UserHeader
        totalCount={users?.length ?? 0}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        isPending={isPending}
      />

      <UserQuotaPanel />

      <Card className="gap-0 overflow-hidden py-0">
        <UserFiltre onDeleteClick={() => setDeleteConfirmOpen(true)} />

        {isLoading ? (
          <TableSkeleton />
        ) : isError ? (
          <EmptyState
            icon={<UserX />}
            title="Chargement impossible"
            description="La liste des utilisateurs n'a pas pu être récupérée. Réessayez dans un instant."
          />
        ) : filteredUsers.length === 0 ? (
          users && users.length > 0 ? (
            <EmptyState
              icon={<SearchX />}
              title="Aucun résultat"
              description="Aucun utilisateur ne correspond à cette recherche ou à ce filtre."
            />
          ) : (
            <EmptyState
              icon={<UserX />}
              title="Aucun utilisateur"
              description="Ajoutez un premier compte pour commencer."
            />
          )
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="w-12 pl-4" />
                <TableHead>Utilisateur</TableHead>
                <TableHead>Matricule</TableHead>
                <TableHead>Rôle</TableHead>
                <TableHead className="pr-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredUsers.map((user) => (
                <TableRow
                  key={user.id}
                  data-state={selectedIds.has(user.id) ? "selected" : undefined}
                >
                  <TableCell className="pl-4">
                    <Checkbox
                      checked={selectedIds.has(user.id)}
                      onCheckedChange={() => toggleSelected(user.id)}
                      aria-label={`Sélectionner ${user.username ?? user.numero}`}
                      className="border-foreground/40 shadow-xs"
                    />
                  </TableCell>
                  <TableCell className="font-medium">
                    {user.username || (
                      <span className="font-normal text-muted-foreground italic">
                        Sans nom
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">
                    {user.numero}
                  </TableCell>
                  <TableCell>
                    <RoleBadge role={user.role} />
                  </TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      title="Modifier"
                      aria-label={`Modifier ${user.username ?? user.numero}`}
                      onClick={() => openEditDialog(user)}
                    >
                      <Pencil />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Supprimer {selectedCount} utilisateur
              {selectedCount > 1 ? "s" : ""} ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ces comptes seront définitivement supprimés. Cette action est
              irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Annuler
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate(Array.from(selectedIds))}
            >
              {deleteMutation.isPending && (
                <Loader2 className="animate-spin" />
              )}
              Supprimer
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}