// ─── Thèmes de couleurs ──────────────────────────────────────────────────────
// Chaque fichier `src/themes/*.css` est un thème. Il suffit d'en déposer un
// nouveau (mêmes variables que `:root` / `.dark` de index.css) pour qu'il
// apparaisse dans Paramètres → Apparence. Le thème par défaut reste celui de
// index.css : il n'a pas de fichier, on retire simplement la surcharge.
//
// Un fichier peut déclarer son nom affiché avec un commentaire :
//   /* @name Océan */

// `?inline` : on récupère le CSS sous forme de texte (et non injecté
// automatiquement), pour pouvoir n'en appliquer qu'un seul à la fois.
const themeFiles = import.meta.glob("../themes/*.css", {
  query: "?inline",
  import: "default",
  eager: true,
}) as Record<string, string>

export const DEFAULT_COLOR_THEME = "default"
const STYLE_ELEMENT_ID = "color-theme-override"

export interface ThemePreview {
  background: string
  primary: string
  sidebar: string
  muted: string
}

export interface ColorTheme {
  id: string
  label: string
  /** null = thème par défaut (index.css), rien à injecter. */
  css: string | null
  preview: { light: ThemePreview; dark: ThemePreview }
}

function readBlock(css: string, selector: ":root" | ".dark"): string {
  const escaped = selector.replace(".", "\\.")
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`))
  return match?.[1] ?? ""
}

function readVar(block: string, name: string): string {
  const match = block.match(new RegExp(`--${name}\\s*:\\s*([^;]+);`))
  return match?.[1].trim() ?? "transparent"
}

function previewFrom(block: string): ThemePreview {
  return {
    background: readVar(block, "background"),
    primary: readVar(block, "primary"),
    sidebar: readVar(block, "sidebar"),
    muted: readVar(block, "muted-foreground"),
  }
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

// Aperçu du thème par défaut (valeurs de index.css).
const DEFAULT_THEME: ColorTheme = {
  id: DEFAULT_COLOR_THEME,
  label: "Indigo",
  css: null,
  preview: {
    light: {
      background: "oklch(0.9703 0.0083 271.329)",
      primary: "oklch(0.3776 0.1447 264.5076)",
      sidebar: "oklch(0.2244 0.0722 254.3366)",
      muted: "oklch(0.5 0.015 265)",
    },
    dark: {
      background: "oklch(0.17 0 0)",
      primary: "oklch(0.6497 0.1195 264.3295)",
      sidebar: "oklch(0.21 0 0)",
      muted: "oklch(0.709 0 0)",
    },
  },
}

const fileThemes: ColorTheme[] = Object.entries(themeFiles)
  .map(([path, css]) => {
    const id = path.split("/").pop()!.replace(/\.css$/, "")
    const label = css.match(/@name\s+([^*]+?)\s*\*\//)?.[1] ?? capitalize(id)
    return {
      id,
      label,
      css,
      preview: {
        light: previewFrom(readBlock(css, ":root")),
        dark: previewFrom(readBlock(css, ".dark")),
      },
    }
  })
  .sort((a, b) => a.label.localeCompare(b.label, "fr"))

export const COLOR_THEMES: ColorTheme[] = [DEFAULT_THEME, ...fileThemes]

export function isColorThemeId(value: unknown): value is string {
  return COLOR_THEMES.some((t) => t.id === value)
}

/** Remplace le thème de couleurs actif (un seul <style> à la fois). */
export function applyColorTheme(id: string): void {
  const theme = COLOR_THEMES.find((t) => t.id === id) ?? DEFAULT_THEME

  let el = document.getElementById(STYLE_ELEMENT_ID) as HTMLStyleElement | null
  if (!theme.css) {
    el?.remove()
    return
  }
  if (!el) {
    el = document.createElement("style")
    el.id = STYLE_ELEMENT_ID
  }
  el.textContent = theme.css
  // Toujours en dernier dans <head> pour l'emporter sur index.css.
  document.head.appendChild(el)
}