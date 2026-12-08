import { create } from "zustand"
import { persist } from "zustand/middleware"
import { DEFAULT_COLOR_THEME } from "@/lib/color-themes"

interface ColorThemeState {
  /** Identifiant du thème de couleurs (nom du fichier dans src/themes). */
  colorTheme: string
  setColorTheme: (id: string) => void
}

// Le mode clair/sombre reste géré par ThemeProvider (shadcn) ; ce store ne
// s'occupe que de la palette de couleurs. Persisté dans le localStorage.
export const useColorThemeStore = create<ColorThemeState>()(
  persist(
    (set) => ({
      colorTheme: DEFAULT_COLOR_THEME,
      setColorTheme: (id) => set({ colorTheme: id }),
    }),
    { name: "vite-ui-color-theme" }
  )
)