import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { BrowserRouter } from "react-router"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { applyColorTheme } from "@/lib/color-themes"
import { useColorThemeStore } from "@/store/color-theme-store.ts"

const queryClient = new QueryClient()

// Thème de couleurs : appliqué avant le premier rendu (pas de flash), puis à
// chaque changement du store zustand. Un seul CSS de thème est actif à la fois.
applyColorTheme(useColorThemeStore.getState().colorTheme)
useColorThemeStore.subscribe((state) => applyColorTheme(state.colorTheme))

createRoot(document.getElementById("root")!).render(
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
)