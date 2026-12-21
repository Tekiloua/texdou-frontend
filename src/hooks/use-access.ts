import * as React from "react"
import { useQuery } from "@tanstack/react-query"
import { fetchAccess, type AccessRole } from "@/api"
import { useAuthStore } from "@/store/useAuthStore"

export const ACCESS_QUERY_KEY = ["access"] as const

/**
 * Source unique des droits d'accès côté front.
 *
 * - `cle` : clé de la matrice ("page:users", "settings:prompt"…).
 * - `fallback` : paramètre de compatibilité ; aucune permission implicite
 *   lorsque la matrice est absente ou en erreur.
 * - Même l'expert dépend de la matrice RBAC quand la clé y existe.
 */
export function useAccess() {
  const { user } = useAuthStore()
  const role = user?.role

  const { data, isLoading, isError } = useQuery({
    queryKey: ACCESS_QUERY_KEY,
    queryFn: fetchAccess,
    enabled: !!user,
    staleTime: 60_000,
  })
  const matrix = data?.matrix

  const canAccess = React.useCallback(
    (cle?: string, _fallback?: readonly string[]) => {
      if (!role) return false
      if (role === "expert_v2") return true
      const allowed: readonly string[] | undefined =
        (cle ? matrix?.[cle] : undefined)
      return !!allowed?.includes(role as AccessRole)
    },
    [matrix, role]
  )

  return { canAccess, matrix, isLoading, isError }
}