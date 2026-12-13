import { create } from "zustand"
import { persist } from "zustand/middleware"

interface ColorThemeState {
  colorTheme: string
  setColorTheme: (id: string) => void
}

export const useColorThemeStore = create<ColorThemeState>()(
  persist(
    (set) => ({
      colorTheme: "nord",
      setColorTheme: (id) => set({ colorTheme: id }),
    }),
    {
      name: "color-theme-storage",
    }
  )
)