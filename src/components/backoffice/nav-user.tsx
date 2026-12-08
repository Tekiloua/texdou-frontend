import { useState } from "react"
import { useMutation } from "@tanstack/react-query"
import { useNavigate } from "react-router"
import { logoutRequest } from "@/api/api"
import { useAuthStore } from "@/store/useAuthStore"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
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
import { useSidebar } from "@/components/ui/sidebar"
import {
  UserCircleIcon,
  CreditCardIcon,
  SignOutIcon,
} from "@phosphor-icons/react"
import { Loader2 } from "lucide-react"

// Classes partagées (tokens shadcn) — identiques à la page "Statut de texte".
const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
const BTN_DESTRUCTIVE =
  "bg-destructive text-white shadow-xs hover:bg-destructive/90"

export function NavUser({
  user,
}: {
  user: {
    numero: string
    username?: string
    role: string
  }
}) {
  const { isMobile } = useSidebar()
  const navigate = useNavigate()
  const { setUser } = useAuthStore()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const logoutMutation = useMutation({
    mutationFn: logoutRequest,
    onSuccess: () => {
      setUser(null)
      setConfirmOpen(false)
      setSheetOpen(false)
      navigate("/", { replace: true })
    },
  })
  if (!user.username) return <div>Erreur , utilisateur sans nom</div>
  return (
    <div>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <div className="flex cursor-pointer items-center gap-2 rounded-lg p-1.5 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground">
            <Avatar className="size-8 rounded-lg">
              {/* <AvatarImage src={user.avatar} alt={user.name} /> */}
              <AvatarFallback className="rounded-lg bg-primary text-primary-foreground">
                {user.username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <span className="truncate text-sm font-medium">
              {user.username}
            </span>
          </div>
        </SheetTrigger>
        <SheetContent side={isMobile ? "bottom" : "right"}>
          <SheetHeader>
            <SheetTitle className="flex items-center gap-3">
              <Avatar className="size-9 rounded-lg">
                {/* <AvatarImage src={user.avatar} alt={user.name} /> */}
                <AvatarFallback className="rounded-lg bg-primary text-primary-foreground">
                  {user.username.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col text-left">
                <span className="text-sm font-semibold">{user.username}</span>
                <span className="text-xs font-normal text-muted-foreground">
                  {user.numero}
                </span>
              </div>
            </SheetTitle>
          </SheetHeader>

          <div className="flex flex-col gap-1 px-4">
            {/* <button
              type="button"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <UserCircleIcon />
              {user.username}
            </button> */}
            <div className="my-2 h-px bg-border" />

            <button
              type="button"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-destructive transition-colors hover:bg-destructive/10"
              onClick={() => setConfirmOpen(true)}
            >
              <SignOutIcon />
              Se déconnecter
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Confirmation de déconnexion */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Se déconnecter ?</AlertDialogTitle>
            <AlertDialogDescription>
              Vous allez être déconnecté de votre session. Vous devrez vous
              reconnecter pour accéder au backoffice.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <>
              <AlertDialogCancel
                className={BTN_OUTLINE}
                disabled={logoutMutation.isPending}
              >
                Annuler
              </AlertDialogCancel>
              <AlertDialogAction
                disabled={logoutMutation.isPending}
                onClick={(e) => {
                  e.preventDefault()
                  logoutMutation.mutate()
                }}
                className={BTN_DESTRUCTIVE}
              >
                {logoutMutation.isPending && (
                  <Loader2 className="size-4 animate-spin" />
                )}
                Se déconnecter
              </AlertDialogAction>
            </>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}