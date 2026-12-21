import api from "./client"

// ─── Utilisateurs (backoffice, admin) ──────────────────────────────────────

export type UserRole = "normal" | "expert" | "admin" | "expert_v2"

export interface UserRecord {
  id: number
  username: string | null
  numero: string
  role: UserRole
  is_active: boolean
}

export interface UserCreatePayload {
  username?: string | null
  numero: number
  password: string
  role: UserRole
}

export interface UserUpdatePayload {
  username?: string | null
  numero?: number
  password?: string
  role?: UserRole
  is_active?: boolean
}

export const fetchUsers = () => api.get<UserRecord[]>("/users").then((r) => r.data)

export const addUserRequest = (data: UserCreatePayload) =>
  api.post<UserRecord>("/users", data).then((r) => r.data)

export const updateUserRequest = (id: number, data: UserUpdatePayload) =>
  api.put<UserRecord>(`/users/${id}`, data).then((r) => r.data)

export const deleteUserRequest = (id: number) =>
  api.delete(`/users/${id}`).then((r) => r.data)

export const deleteUsersRequest = (ids: number[]) =>
  api.delete("/users", { data: { ids } }).then((r) => r.data)