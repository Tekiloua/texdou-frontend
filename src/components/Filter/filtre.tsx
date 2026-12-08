import * as React from "react"
import { Toaster } from "sonner"
import { Search, X, Check, ChevronDown } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import type { CategorieType, StatutType, ThemeType } from "@/types"
import { useFiltre } from "@/store/useFiltre"

type FiltreProps = {
  dataCategories: CategorieType[]
  dataStatuts: StatutType[]
  dataThemes: ThemeType[]
  docTrouver?: number
}

// Seules les pastilles de statut gardent une couleur sémantique propre
const statutDots: Record<string, string> = {
  "En projet": "#BA7517",
  "En vigueur": "#1D9E75",
  Abrogé: "#E24B4A",
  Modifié: "#4A90E2",
  "Modifié et remplacé": "#4A90E2",
}

const CURRENT_YEAR = new Date().getFullYear()
const DECADES = Array.from(
  { length: Math.ceil((CURRENT_YEAR - 1989) / 10) },
  (_, i) => {
    const start = CURRENT_YEAR - i * 10
    const end = Math.max(start - 9, 1990)
    return {
      label: `${end} – ${start}`,
      years: Array.from({ length: start - end + 1 }, (_, j) => start - j),
    }
  }
)

/* ───────────── Styles partagés (variables CSS shadcn uniquement) ───────────── */

// Champ (input / select / date) : fond + bordure toujours présents
const fieldBase =
  "h-[38px] w-full rounded-md border border-input bg-background dark:bg-input/30 text-[12.5px] font-medium text-foreground transition-colors outline-none"
const fieldFocus =
  "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50"

// Panneau dropdown : fond + bordure toujours présents
const dropdownPanel =
  "z-50 min-w-[200px] rounded-lg border border-border bg-popover p-1.5 text-popover-foreground shadow-lg"

const menuItemBase =
  "flex cursor-pointer items-center gap-2.5 rounded-[7px] px-3 py-2 text-[12.5px] font-medium text-inherit transition-colors outline-none focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground data-[state=open]:bg-accent"

const menuTitle =
  "px-3 pt-1 pb-1 text-[10px] font-bold tracking-[0.2em] text-muted-foreground uppercase"

const labelStyle =
  "mb-1.5 block text-[11px] font-semibold uppercase tracking-widest text-muted-foreground"

/* ───────────── Petits composants ───────────── */

const CheckIcon = ({ visible }: { visible: boolean }) => (
  <Check
    className={cn(
      "size-3.5 shrink-0 text-primary",
      visible ? "opacity-100" : "opacity-0"
    )}
  />
)

const StatutBadge = ({ nom }: { nom: string }) => {
  const dot = statutDots[nom]
  if (!dot) return <>{nom}</>
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold">
      <span
        className="size-1.5 shrink-0 rounded-full"
        style={{ background: dot }}
      />
      {nom}
    </span>
  )
}

// Déclencheur de select (forwardRef pour fonctionner avec DropdownMenuTrigger asChild)
const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  {
    label: string
    value?: string
    active: boolean
  } & React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ label, value, active, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    className={cn(
      fieldBase,
      "flex items-center justify-between gap-2 px-3 text-left",
      "hover:bg-accent/50 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
      "data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-ring/50",
      active && "border-primary text-primary",
      className
    )}
    {...props}
  >
    <span className="truncate">{value || label}</span>
    <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
  </button>
))
SelectTrigger.displayName = "SelectTrigger"

// Champ date natif avec bouton d'effacement
const DateInput = ({
  value,
  onChange,
  min,
  max,
}: {
  value: Date | undefined
  onChange: (date: Date | undefined) => void
  min?: Date
  max?: Date
}) => (
  <div
    className={cn(
      fieldBase,
      fieldFocus,
      "flex items-center gap-2 px-3",
      value && "border-primary"
    )}
  >
    <input
      type="date"
      value={value ? format(value, "yyyy-MM-dd") : ""}
      min={min ? format(min, "yyyy-MM-dd") : undefined}
      max={max ? format(max, "yyyy-MM-dd") : undefined}
      onChange={(e) => {
        if (!e.target.value) return onChange(undefined)
        // "T00:00:00" => minuit en heure locale (évite le décalage UTC)
        const d = new Date(e.target.value + "T00:00:00")
        if (!isNaN(d.getTime())) onChange(d)
      }}
      className="flex-1 bg-transparent text-[12.5px] font-medium text-foreground outline-none dark:[color-scheme:dark]"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange(undefined)}
        aria-label="Effacer la date"
      >
        <X className="size-3 text-muted-foreground transition-colors hover:text-foreground" />
      </button>
    )}
  </div>
)

/* ───────────── Composant principal ───────────── */

export const Filtre = ({
  dataCategories,
  dataStatuts,
  dataThemes,
}: FiltreProps) => {
  const {
    annee,
    categorie,
    statut,
    date_debut,
    date_fin,
    mots_cles,
    theme,
    tri,
    updateAnnee,
    updateCategorie,
    updateDateDebut,
    updateDateFin,
    updateMotsCles,
    updateTheme,
    updateStatut,
    updateTri,
  } = useFiltre()

  const selectedCatLabel =
    categorie && categorie !== "toutes_les_categories" ? categorie : undefined
  const selectedStatutLabel =
    statut && statut !== "tous_les_statuts" ? statut : undefined
  const selectedThemeLabel =
    theme && theme !== "tous_les_themes" ? theme : undefined

  // Affiche le bouton "Réinitialiser les filtres" s'il y a au moins un filtre
  const hasFilters =
    !!selectedCatLabel ||
    !!selectedStatutLabel ||
    !!selectedThemeLabel ||
    !!mots_cles ||
    !!annee ||
    !!date_debut ||
    !!date_fin

  const clearAll = () => {
    updateCategorie(undefined)
    updateTheme(undefined)
    updateStatut(undefined)
    updateMotsCles(undefined)
    updateDateDebut(undefined)
    updateDateFin(undefined)
    updateAnnee(undefined)
  }

  const renderThemeItems = (
    themes: ThemeType[],
    depth = 0
  ): React.ReactNode[] =>
    themes.flatMap((t) => {
      const item = (
        <DropdownMenuItem
          key={t.id}
          onClick={() => updateTheme(t.nom ?? "")}
          className={menuItemBase}
          style={{ paddingLeft: 12 + depth * 16 }}
        >
          <CheckIcon visible={t.nom === selectedThemeLabel} />
          {depth > 0 && (
            <span className="shrink-0 text-muted-foreground">└─</span>
          )}
          <span className={depth === 0 ? "font-semibold" : undefined}>
            {t.nom}
          </span>
        </DropdownMenuItem>
      )

      return t.sous_themes && t.sous_themes.length > 0
        ? [item, ...renderThemeItems(t.sous_themes, depth + 1)]
        : [item]
    })

  return (
    <div className="rounded-[5px] border border-border bg-card p-5 text-card-foreground">
      <Toaster position="top-center" />

      {/* ── Row 1: Mots clés | Catégorie | Thème | Statut ── */}
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Mots clés */}
        <div>
          <label className={labelStyle}>Mots clés :</label>
          <div
            className={cn(
              fieldBase,
              fieldFocus,
              "flex items-center gap-2 px-3",
              mots_cles && "border-primary"
            )}
          >
            <Search
              className={cn(
                "size-3.5 shrink-0",
                mots_cles ? "text-primary" : "text-muted-foreground"
              )}
            />
            <input
              placeholder="Rechercher…"
              value={mots_cles ?? ""}
              onChange={(e) => updateMotsCles(e.target.value || undefined)}
              className="h-full flex-1 bg-transparent text-[12.5px] font-medium text-foreground outline-none placeholder:text-muted-foreground"
            />
            {mots_cles && (
              <button
                type="button"
                onClick={() => updateMotsCles(undefined)}
                aria-label="Effacer les mots clés"
              >
                <X className="size-3 text-muted-foreground transition-colors hover:text-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Catégorie */}
        <div>
          <label className={labelStyle}>Catégorie :</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SelectTrigger
                label="Toutes les catégories"
                value={selectedCatLabel}
                active={!!selectedCatLabel}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={4}
              className={dropdownPanel}
            >
              <p className={menuTitle}>Catégorie</p>
              <DropdownMenuItem
                onClick={() => {
                  updateCategorie("toutes_les_categories")
                  updateStatut("tous_les_statuts")
                }}
                className={menuItemBase}
              >
                <CheckIcon
                  visible={!categorie || categorie === "toutes_les_categories"}
                />
                Toutes les catégories
              </DropdownMenuItem>
              {dataCategories.map((cat) => (
                <DropdownMenuSub key={cat.id}>
                  <DropdownMenuSubTrigger
                    className={menuItemBase}
                    onClick={() => updateCategorie(cat.nom ?? "")}
                  >
                    <CheckIcon visible={categorie === cat.nom} />
                    {cat.nom}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent
                    className={cn(dropdownPanel, "min-w-[160px]")}
                  >
                    <p className={menuTitle}>Statut</p>
                    <DropdownMenuItem
                      onClick={() => {
                        updateCategorie(cat.nom ?? "")
                        updateStatut("tous_les_statuts")
                      }}
                      className={menuItemBase}
                    >
                      <CheckIcon
                        visible={!statut || statut === "tous_les_statuts"}
                      />
                      Tous les statuts
                    </DropdownMenuItem>
                    {dataStatuts.map((s) => (
                      <DropdownMenuItem
                        key={s.id}
                        onClick={() => {
                          updateCategorie(cat.nom ?? "")
                          updateStatut(s.nom ?? "")
                        }}
                        className={menuItemBase}
                      >
                        <CheckIcon visible={statut === s.nom} />
                        <StatutBadge nom={s.nom ?? ""} />
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Thème */}
        <div>
          <label className={labelStyle}>Thème :</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SelectTrigger
                label="Tous les thèmes"
                value={selectedThemeLabel}
                active={!!selectedThemeLabel}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={4}
              className={cn(dropdownPanel, "max-h-80 overflow-y-auto")}
            >
              <p className={menuTitle}>Thème</p>
              <DropdownMenuItem
                onClick={() => updateTheme(undefined)}
                className={menuItemBase}
              >
                <CheckIcon visible={!theme || theme === "tous_les_themes"} />
                Tous les thèmes
              </DropdownMenuItem>
              {renderThemeItems(dataThemes)}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Statut */}
        <div>
          <label className={labelStyle}>Statut :</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SelectTrigger
                label="Tous les statuts"
                value={selectedStatutLabel}
                active={!!selectedStatutLabel}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={4}
              className={dropdownPanel}
            >
              <p className={menuTitle}>Statut</p>
              <DropdownMenuItem
                onClick={() => updateStatut("tous_les_statuts")}
                className={menuItemBase}
              >
                <CheckIcon visible={!statut || statut === "tous_les_statuts"} />
                Tous les statuts
              </DropdownMenuItem>
              {dataStatuts.map((s) => (
                <DropdownMenuItem
                  key={s.id}
                  onClick={() => updateStatut(s.nom ?? "")}
                  className={menuItemBase}
                >
                  <CheckIcon visible={statut === s.nom} />
                  <StatutBadge nom={s.nom ?? ""} />
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Divider ── */}
      <div className="my-4 border-t border-border" />

      {/* ── Row 2: Du | Au | Année | Afficher par ── */}
      <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Du */}
        <div>
          <label className={labelStyle}>Du :</label>
          <DateInput value={date_debut} onChange={updateDateDebut} max={date_fin} />
        </div>

        {/* Au */}
        <div>
          <label className={labelStyle}>Au :</label>
          <DateInput value={date_fin} onChange={updateDateFin} min={date_debut} />
        </div>

        {/* Année */}
        <div>
          <label className={labelStyle}>Année :</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SelectTrigger
                label="Toutes les années"
                value={annee ? String(annee) : undefined}
                active={!!annee}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              sideOffset={4}
              className={dropdownPanel}
            >
              <p className={menuTitle}>Année</p>
              <DropdownMenuItem
                onClick={() => updateAnnee(undefined)}
                className={menuItemBase}
              >
                <CheckIcon visible={!annee} />
                Toutes les années
              </DropdownMenuItem>
              {DECADES.map((decade) => {
                const decadeActive = decade.years.some((y) => y === annee)
                return (
                  <DropdownMenuSub key={decade.label}>
                    <DropdownMenuSubTrigger
                      className={cn(menuItemBase, decadeActive && "text-primary")}
                    >
                      <span
                        className={cn(
                          "size-3.5 shrink-0 rounded border-[1.5px]",
                          decadeActive ? "border-primary" : "border-border"
                        )}
                      />
                      {decade.label}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent
                      className={cn(dropdownPanel, "min-w-[130px]")}
                    >
                      {decade.years.map((year) => (
                        <DropdownMenuItem
                          key={year}
                          onClick={() => updateAnnee(year)}
                          className={cn(
                            menuItemBase,
                            annee === year && "text-primary"
                          )}
                        >
                          <CheckIcon visible={annee === year} />
                          {year}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Afficher par */}
        <div>
          <label className={labelStyle}>Afficher par :</label>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <SelectTrigger
                label="Plus récent au plus ancien"
                value={
                  tri === "ancien"
                    ? "Plus ancien au plus récent"
                    : "Plus récent au plus ancien"
                }
                active={false}
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              sideOffset={4}
              className={dropdownPanel}
            >
              <p className={menuTitle}>Tri</p>
              {[
                { value: "recent", label: "Plus récent au plus ancien" },
                { value: "ancien", label: "Plus ancien au plus récent" },
              ].map((opt) => (
                <DropdownMenuItem
                  key={opt.value}
                  onClick={() => updateTri(opt.value as "recent" | "ancien")}
                  className={menuItemBase}
                >
                  <CheckIcon visible={tri === opt.value} />
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* ── Reset row ── */}
      {hasFilters && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={clearAll}
            className="flex items-center gap-1.5 rounded-md border border-destructive/40 px-3 py-1.5 text-[12px] font-semibold text-destructive transition-colors hover:bg-destructive/10"
          >
            <X className="size-3.5" />
            Réinitialiser les filtres
          </button>
        </div>
      )}
    </div>
  )
}