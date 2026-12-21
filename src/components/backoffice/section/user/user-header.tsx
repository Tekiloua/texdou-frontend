import { useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Users as UsersIcon, UserPlus, UserPen, Loader2 } from "lucide-react"
import { useUserStore } from "./store/user-store"
import {
  EMPTY_FORM,
  type UserFormValues,
  type UserRole,
} from "./types/user-types"

// ─── Formulaire d'ajout / édition ────────────────────────────────────────────
// Un seul formulaire pour les deux cas : en édition, le mot de passe est
// optionnel (vide = inchangé). Un Dialog convient mieux qu'un AlertDialog
// pour un formulaire (l'AlertDialog est réservé aux confirmations).

const INPUT =
  "h-10 border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"

function UserFormDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  onSubmit,
  isPending,
  errorMessage,
  canAssignExpert,
  protectedAccount,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  mode: "add" | "edit"
  initialValues: UserFormValues
  onSubmit: (values: UserFormValues) => void
  isPending: boolean
  errorMessage: string | null
  canAssignExpert: boolean
  protectedAccount: boolean
}) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UserFormValues>({ values: initialValues })

  const role = watch("role")

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) reset(EMPTY_FORM)
      }}
    >
      <DialogContent className="gap-0 bg-card p-0 sm:max-w-lg">
        <DialogHeader className="gap-1.5 border-b px-6 py-5 text-left">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              {mode === "add" ? (
                <UserPlus className="size-4" />
              ) : (
                <UserPen className="size-4" />
              )}
            </span>
            <div className="space-y-0.5">
              <DialogTitle className="text-base leading-none font-semibold">
                {mode === "add"
                  ? "Ajouter un utilisateur"
                  : "Modifier l'utilisateur"}
              </DialogTitle>
              <DialogDescription className="text-sm">
                {mode === "add"
                  ? "Créez un compte et attribuez-lui un rôle."
                  : `Modifiez les informations de ${initialValues.username || "ce compte"}.`}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          id="user-form"
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 gap-x-4 gap-y-5 px-6 py-6 sm:grid-cols-2"
        >
          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="username">Nom d'utilisateur</Label>
            <Input
              id="username"
              maxLength={100}
              {...register("username", {
                maxLength: {
                  value: 100,
                  message: "Le nom ne doit pas dépasser 100 caractères",
                },
                setValueAs: (value: string) => value.trim(),
              })}
              placeholder="Ex. Jean Rakoto"
              className={INPUT}
              aria-invalid={!!errors.username}
            />
            {errors.username && (
              <p className="text-xs text-destructive">
                {errors.username.message}
              </p>
            )}
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor="numero">Matricule</Label>
            <Input
              id="numero"
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoComplete="off"
              aria-invalid={!!errors.numero}
              {...register("numero", {
                required: "Le matricule est requis",
                pattern: {
                  value: /^[0-9]{6}$/,
                  message: "Le matricule doit contenir exactement 6 chiffres",
                },
              })}
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value
                  .replace(/\D/g, "")
                  .slice(0, 6)
              }}
              placeholder="Ex. 100042"
              className={`${INPUT} tabular-nums`}
            />
            {errors.numero && (
              <p className="text-xs text-destructive">
                {errors.numero.message}
              </p>
            )}
          </div>

          <div className="grid content-start gap-2">
            <Label htmlFor="role">Rôle</Label>
            <Select
              value={role}
              disabled={protectedAccount}
              onValueChange={(value) => setValue("role", value as UserRole)}
            >
              <SelectTrigger id="role" className={`${INPUT} w-full`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Normal</SelectItem>
                {canAssignExpert && (
                  <SelectItem value="expert">Expert</SelectItem>
                )}
                <SelectItem value="admin">Administrateur</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2 sm:col-span-2">
            <Label htmlFor="password">
              Mot de passe
              {mode === "add" && <span className="text-destructive">*</span>}
            </Label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              aria-invalid={!!errors.password}
              {...register("password", {
                required: mode === "add" ? "Le mot de passe est requis" : false,
                minLength: {
                  value: 8,
                  message:
                    "Le mot de passe doit contenir au moins 8 caractères",
                },
              })}
              placeholder={
                mode === "add"
                  ? "Entrez un mot de passe"
                  : "Laissez vide pour ne pas modifier"
              }
              className={INPUT}
            />
            {errors.password ? (
              <p className="text-xs text-destructive">
                {errors.password.message}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {mode === "add"
                  ? "8 caractères minimum."
                  : "Renseignez-le uniquement pour le changer."}
              </p>
            )}
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive sm:col-span-2"
            >
              {errorMessage}
            </p>
          )}
        </form>

        <DialogFooter className="border-t bg-muted/40 px-6 py-4 sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className={BTN_OUTLINE}
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            form="user-form"
            className={BTN_PRIMARY}
            disabled={isPending || protectedAccount}
          >
            {isPending && <Loader2 className="animate-spin" />}
            {mode === "add" ? "Créer" : "Enregistrer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── En-tête de la section ────────────────────────────────────────────────────

export function UserHeader({
  totalCount,
  initialValues,
  onSubmit,
  isPending,
  canAssignExpert,
  protectedAccount,
}: {
  totalCount: number
  initialValues: UserFormValues
  onSubmit: (values: UserFormValues) => void
  isPending: boolean
  canAssignExpert: boolean
  protectedAccount: boolean
}) {
  const formOpen = useUserStore((s) => s.formOpen)
  const setFormOpen = useUserStore((s) => s.setFormOpen)
  const editingUser = useUserStore((s) => s.editingUser)
  const formError = useUserStore((s) => s.formError)
  const openAddDialog = useUserStore((s) => s.openAddDialog)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <UsersIcon className="size-5" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight">
              Utilisateurs
            </h1>
            <p className="text-sm text-muted-foreground">
              {totalCount} compte{totalCount > 1 ? "s" : ""} enregistré
              {totalCount > 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <Button type="button" className={BTN_PRIMARY} onClick={openAddDialog}>
          <UserPlus />
          Ajouter un utilisateur
        </Button>
      </div>

      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        mode={editingUser ? "edit" : "add"}
        initialValues={initialValues}
        onSubmit={onSubmit}
        isPending={isPending}
        errorMessage={formError}
        canAssignExpert={canAssignExpert}
        protectedAccount={protectedAccount}
      />
    </>
  )
}
