import api from "./client"

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const loginRequest = (data: { numero: string; password: string }) =>
  api.post("/login", data).then((r) => r.data)

export const registerRequest = (data: {
  username: string
  numero: number
  password: string
}) => api.post("/register", data).then((r) => r.data)

export const logoutRequest = () => api.post("/logout")

// Une API injoignable ne doit pas immobiliser indéfiniment les routes privées.
export const fetchMe = () => api.get("/me", { timeout: 8000 }).then((r) => r.data)