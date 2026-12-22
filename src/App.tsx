import { Chatbot } from "./components/backoffice/chatbot/chatbot"
import { Navigate, Route, Routes } from "react-router"
import { LoginForm } from "./components/login-form"
import { useInitAuth } from "./auth/useInitAuth"
import { TexteDouaniere } from "./components/textedouaniere/texte-douaniere"
import { TexteDouaniereDetails } from "./components/textedouaniere/texte-douaniere-details"
import { BackOffice } from "./components/backoffice/backoffice"
import { CategorySection } from "./components/backoffice/section/categorie/categorie-section"
import { ThemeSection } from "./components/backoffice/section/theme/theme-section"
import { TextesSection } from "./components/backoffice/section/textes/textes-section"
import { AddTexteSection } from "./components/backoffice/section/add-texte/add-texte-section"
import { StatutSection } from "./components/backoffice/section/statut/statut-section"
import ProtectedRoute from "./components/protected-route"
import { PermissionGuard } from "./components/permission-guard"
import Home from "./components/home"
import { Users } from "./components/backoffice/section/user/users-section"
import { CodeDouanesSection } from "./components/backoffice/section/code_des_douanes/code-douanes-section"
import { ConsommationSection } from "./components/backoffice/section/consommation/consommation-section"
import { HistoriqueSection } from "./components/backoffice/section/historique/historique-section"
import { ApercuSection } from "./components/backoffice/section/apercu/apercu-section"
import { ApercuSectionDetails } from "./components/backoffice/section/apercu/apercu-section-details"
import { BDDVectorielle } from "./components/backoffice/section/bdd_vectorielle/bdd-vectorielle-section"

// ─── Chemins publics centralisés ────────────────────────────────────────────

export default function App() {
  useInitAuth()
  // Les pages publiques restent accessibles même si /me est lent ou inaccessible.
  // Seul ProtectedRoute attend la fin de la vérification de session.

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{
        fontFamily: "'Plus Jakarta Sans', sans-serif",
      }}
    >
      <main className="flex-1">
        <Routes>
          {/* ── Publiques ─────────────────────────────────────────── */}
          <Route path="/" element={<Home />} />
          <Route path="/douane/texdou" element={<TexteDouaniere />} />
          <Route
            path="/douane/texdou/:id"
            element={<TexteDouaniereDetails />}
          />

          {/* ── Backoffice (privé) ───────────────────────────────────
              Toute la branche /douane/backoffice/* est protégée : le
              layout parent est enveloppé dans ProtectedRoute, donc
              toutes les routes filles (rendues via <Outlet />) héritent
              automatiquement de la protection. Pas besoin de re-wrapper
              chaque enfant individuellement. */}
          <Route
            path="/douane/backoffice"
            element={
              <ProtectedRoute>
                <BackOffice />
              </ProtectedRoute>
            }
          >
            {/* <Route path="" element={<PermissionGuard permission="page:textes"><TextesSection /></PermissionGuard>} /> */}
            <Route
              index
              element={
                <PermissionGuard permission="page:textes">
                  <TextesSection />
                </PermissionGuard>
              }
            />
            <Route
              path="apercu"
              element={
                <PermissionGuard permission="page:apercu">
                  <ApercuSection />
                </PermissionGuard>
              }
            >
              <Route
                path=":id"
                element={
                  <PermissionGuard permission="page:apercu">
                    <ApercuSectionDetails />
                  </PermissionGuard>
                }
              />
            </Route>
            <Route
              path="bdd-vectorielle"
              element={
                <PermissionGuard permission="page:bdd-vectorielle">
                  <BDDVectorielle />
                </PermissionGuard>
              }
            ></Route>
            <Route
              path="add-categorie"
              element={
                <PermissionGuard permission="page:categories">
                  <CategorySection />
                </PermissionGuard>
              }
            />
            <Route
              path="add-texte"
              element={
                <PermissionGuard permission="page:add-texte">
                  <AddTexteSection />
                </PermissionGuard>
              }
            />
            <Route
              path="edit-texte/:id"
              element={
                <PermissionGuard permission="page:add-texte">
                  <AddTexteSection />
                </PermissionGuard>
              }
            />
            <Route
              path="add-theme"
              element={
                <PermissionGuard permission="page:themes">
                  <ThemeSection />
                </PermissionGuard>
              }
            />
            <Route
              path="add-statut"
              element={
                <PermissionGuard permission="page:statuts">
                  <StatutSection />
                </PermissionGuard>
              }
            />
            <Route
              path="chatbot"
              element={
                <PermissionGuard permission="page:chatbot">
                  <Chatbot />
                </PermissionGuard>
              }
            />
            <Route
              path="users"
              element={
                <PermissionGuard permission="page:users">
                  <Users />
                </PermissionGuard>
              }
            />
            <Route
              path="code-des-douanes"
              element={
                <PermissionGuard permission="page:code-douanes">
                  <CodeDouanesSection />
                </PermissionGuard>
              }
            />
            <Route
              path="historiques"
              element={
                <PermissionGuard permission="page:historiques">
                  <HistoriqueSection />
                </PermissionGuard>
              }
            />
            <Route
              path="consommations"
              element={
                <PermissionGuard permission="page:consommations">
                  <ConsommationSection />
                </PermissionGuard>
              }
            />
          </Route>

          {/* Authentification — route canonique = ROUTES.login ("/login") */}
          <Route path="/douane/manager" element={<LoginForm />} />

          {/* ── Fallback ──────────────────────────────────────────── */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}
