import type { ReactNode } from "react"
import { Link } from "react-router"
import { useAccess } from "@/hooks/use-access"
import { useAuthStore } from "@/store/useAuthStore"

export function PermissionGuard({ permission, children }: {
  permission: string
  children: ReactNode
}) {
  const { canAccess, isLoading, isError } = useAccess()
  const expertV2 = useAuthStore((s) => s.user?.role === "expert_v2")
  if (isLoading) return <div role="status" className="p-8">Vérification des accès…</div>
  if ((!expertV2 && isError) || !canAccess(permission)) {
    return <main className="mx-auto max-w-lg p-10 text-center">
      <h1 className="text-2xl font-bold">403 — Accès interdit</h1>
      <p className="my-4">Votre rôle ne possède pas la permission {permission}.</p>
      <Link className="underline" to="/">Retour à l’accueil</Link>
    </main>
  }
  return <>{children}</>
}
