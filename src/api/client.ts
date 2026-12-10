import axios from "axios"

// Exporté (en plus d'être utilisé ci-dessous pour l'instance axios) pour les
// rares cas où un appel réseau ne peut pas passer par l'instance `api`
// (ex: streaming SSE via fetch() natif dans useDocumentAnalysis.ts, qui a
// besoin de lire le body en flux — chose qu'axios ne permet pas).
export const SERVER_URL = import.meta.env.VITE_SERVER_URL

// ─── Axios instance ───────────────────────────────────────────────────────────
const api = axios.create({
  baseURL: SERVER_URL,
  withCredentials: true, // envoie le cookie access_token automatiquement
})

// ─── Intercepteur 401 : session expirée ou absente ────────────────────────────
//
// On exclut les URLs "silencieuses" (init, auth, register) pour lesquelles un
// 401 est attendu ou géré localement par le composant. Toute autre route
// protégée qui renvoie 401 redirige vers le login.
//
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error?.config?.url ?? ""
    const status: number | undefined = error?.response?.status

    // URLs pour lesquelles un 401 ne doit JAMAIS déclencher une redirection :
    //   - /me      : appel d'initialisation au montage (useInitAuth)
    //   - /login   : identifiants incorrects → géré localement dans LoginForm
    //   - /register: numéro déjà utilisé, etc. → géré localement
    const silentUrls = ["/me", "/login", "/register"]
    const isSilent = silentUrls.some((u) => url.includes(u))

    if (status === 401 && !isSilent) {
      const publicPaths = ["/douane/manager", "/register"]
      if (!publicPaths.includes(window.location.pathname)) {
        window.location.href = "/douane/manager"
      }
    }

    return Promise.reject(error)
  }
)

export default api