import type { ReactNode } from "react"
import { Link } from "react-router"
import { useAccess } from "@/hooks/use-access"

export function PermissionGuard({ permission, children }: {
  permission: string
  children: ReactNode
}) {
  const { canAccess, isLoading, isError } = useAccess()
  if (isLoading) return <div role="status" className="p-8">Vérification des accès…</div>
  if (isError || !canAccess(permission)) {
    return <main className="mx-auto max-w-lg p-10 text-center">
      <h1 className="text-2xl font-bold">403 — Accès interdit</h1>
      <p className="my-4">Votre rôle ne possède pas la permission {permission}.</p>
      <Link className="underline" to="/">Retour à l’accueil</Link>
    </main>
  }
  return <>{children}</>
}
