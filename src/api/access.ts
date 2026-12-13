import api from "./client"

// ─── Accès par rôle (settings, expert) ─────────────────────────────────────

export type AccessRole = "normal" | "admin" | "expert"

/** { "page:users": ["admin", "expert"], ... } */
export type AccessMatrix = Record<string, AccessRole[]>

export interface AccessMatrixResponse {
  matrix: AccessMatrix
}

export interface AccessItemUpdate {
  cle: string
  roles: AccessRole[]
}

export interface AccessUpdatePayload {
  changes: AccessItemUpdate[]
}

export const fetchAccess = () =>
  api.get<AccessMatrixResponse>("/access").then((r) => r.data)

export const updateAccessRequest = (data: AccessUpdatePayload) =>
  api.put<AccessMatrixResponse>("/access", data).then((r) => r.data)