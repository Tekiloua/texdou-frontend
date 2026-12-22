import { useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useQuery } from "@tanstack/react-query"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts"
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarRange,
  Check,
  ChevronDown,
  Coins,
  Gauge,
  RotateCcw,
  Search,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchConsommations, fetchUsers, type Consommation } from "@/api/api"
import { useAuthStore } from "@/store/useAuthStore"
import { BTN_OUTLINE, BTN_PRIMARY, INPUT } from "./form-styles"

// ─── Types ────────────────────────────────────────────────────────────────────

interface ChartPoint {
  date: string
  sortKey: number
  input: number
  output: number
  total: number
}

type PresetKey = "7d" | "30d" | "90d" | "all"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toISODate(d: Date) {
  return d.toISOString().slice(0, 10)
}

function presetRange(preset: Exclude<PresetKey, "all">): {
  debut: string
  fin: string
} {
  const end = new Date()
  const start = new Date()
  const days = preset === "7d" ? 6 : preset === "30d" ? 29 : 89
  start.setDate(end.getDate() - days)
  return { debut: toISODate(start), fin: toISODate(end) }
}

function filterByDateRange(
  data: Consommation[],
  dateDebut: string,
  dateFin: string
): Consommation[] {
  if (!dateDebut && !dateFin) return data

  // Bounds are inclusive. dateDebut/dateFin come from <input type="date"> as "YYYY-MM-DD".
  const start = dateDebut ? new Date(`${dateDebut}T00:00:00`) : null
  const end = dateFin ? new Date(`${dateFin}T23:59:59.999`) : null

  return data.filter((c) => {
    const d = new Date(c.created_at)
    if (start && d < start) return false
    if (end && d > end) return false
    return true
  })
}

function groupByDate(data: Consommation[]): ChartPoint[] {
  const map: Record<
    string,
    { input: number; output: number; sortKey: number }
  > = {}

  for (const c of data) {
    const d = new Date(c.created_at)
    const date = d.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
    })
    if (!map[date]) {
      map[date] = {
        input: 0,
        output: 0,
        sortKey: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(),
      }
    }
    map[date].input += c.input
    map[date].output += c.output
  }

  return Object.entries(map)
    .map(([date, v]) => ({
      date,
      sortKey: v.sortKey,
      input: v.input,
      output: v.output,
      total: v.input + v.output,
    }))
    .sort((a, b) => a.sortKey - b.sortKey)
}

function formatNumber(n: number) {
  return n.toLocaleString("fr-FR")
}

function formatCompact(n: number) {
  return new Intl.NumberFormat("fr-FR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n)
}

const seriesLabel: Record<string, string> = {
  input: "Entrants",
  output: "Sortants",
  total: "Total",
}

const seriesColor: Record<string, string> = {
  input: "var(--chart-1)",
  output: "var(--chart-2)",
  total: "var(--chart-5)",
}

// ─── Tooltip custom (tokens shadcn) ───────────────────────────────────────────

interface TooltipEntry {
  dataKey?: string | number
  name?: string | number
  value?: number | string | Array<number | string>
  color?: string
}

interface ConsommationTooltipProps {
  active?: boolean
  payload?: TooltipEntry[]
  label?: string | number
}

function ConsommationTooltip({
  active,
  payload,
  label,
}: ConsommationTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const total = payload.reduce(
    (s, e) => s + (typeof e.value === "number" ? e.value : 0),
    0
  )

  return (
    <div className="min-w-40 rounded-lg border bg-popover px-3.5 py-3 text-xs text-popover-foreground shadow-md">
      <p className="mb-2 font-semibold">{label}</p>
      <div className="space-y-1.5">
        {payload.map((entry) => {
          const key = String(entry.dataKey ?? entry.name ?? "")
          const value = typeof entry.value === "number" ? entry.value : 0
          return (
            <div key={key} className="flex items-center gap-2">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: seriesColor[key] ?? entry.color }}
              />
              <span className="text-muted-foreground">
                {seriesLabel[key] ?? key}
              </span>
              <span className="ml-auto font-medium tabular-nums">
                {formatNumber(value)}
              </span>
            </div>
          )
        })}
        <div className="mt-1.5 flex items-center gap-2 border-t pt-1.5">
          <span className="text-muted-foreground">Total</span>
          <span className="ml-auto font-semibold tabular-nums">
            {formatNumber(total)}
          </span>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  title,
  icon,
  value,
  full,
  children,
  valueClass = "",
}: {
  title: string
  icon: React.ReactNode
  value: string
  full: string
  children: React.ReactNode
  valueClass?: string
}) {
  return (
    <Card className="gap-2 py-5">
      <CardHeader className="pb-0">
        <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground [&>svg]:size-4">
          {icon}
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p
          className={`text-3xl font-semibold tabular-nums ${valueClass}`}
          title={full}
        >
          {value}
        </p>
        <div className="mt-2">{children}</div>
      </CardContent>
    </Card>
  )
}

function ShareBar({ pct, barClass }: { pct: number; barClass: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full rounded-full ${barClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">{pct}%</span>
    </div>
  )
}

// ─── Filtre utilisateur : liste déroulante avec recherche ─────────────────────
//
// 8 lignes visibles (8 × h-9 = max-h-72), le reste au défilement.
// La recherche porte sur le libellé complet « Nom - Matricule ».

interface UserFilterOption {
  numero: string
  tokens: number
}

const normalizeText = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

function UserFilter({
  options,
  value,
  showTokens,
  getLabel,
  onChange,
}: {
  options: UserFilterOption[]
  // "" = tous ; "__mine" = vue « Mes consommations » ; sinon un matricule
  value: string
  showTokens: boolean
  getLabel: (numero: string) => string
  onChange: (value: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [pos, setPos] = useState<{
    left: number
    top?: number
    bottom?: number
  } | null>(null)

  const PANEL_WIDTH = 288 // w-72
  const PANEL_HEIGHT = 340 // recherche (~37px) + 8 lignes (288px) + marge

  useEffect(() => {
    if (!open) return

    // Le menu est rendu dans document.body (position fixed) : on le place
    // à partir du bouton, et on l'ouvre vers le haut s'il manque de place.
    const updatePos = () => {
      const r = triggerRef.current?.getBoundingClientRect()
      if (!r) return
      const spaceBelow = window.innerHeight - r.bottom
      const openUp = spaceBelow < PANEL_HEIGHT && r.top > spaceBelow
      const left = Math.max(
        8,
        Math.min(r.left, window.innerWidth - PANEL_WIDTH - 8)
      )
      setPos(
        openUp
          ? { left, bottom: window.innerHeight - r.top + 4 }
          : { left, top: r.bottom + 4 }
      )
    }
    updatePos()

    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (rootRef.current?.contains(t) || panelRef.current?.contains(t)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    // capture = true : attrape aussi le scroll des conteneurs internes
    window.addEventListener("scroll", updatePos, true)
    window.addEventListener("resize", updatePos)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
      window.removeEventListener("scroll", updatePos, true)
      window.removeEventListener("resize", updatePos)
    }
  }, [open])

  // Le champ n'existe qu'une fois le menu positionné : on focus à ce moment-là.
  const positioned = pos !== null
  useEffect(() => {
    if (open && positioned) inputRef.current?.focus()
  }, [open, positioned])

  const q = normalizeText(query.trim())
  const filtered = q
    ? options.filter((o) => normalizeText(getLabel(o.numero)).includes(q))
    : options

  const choose = (v: string) => {
    onChange(v)
    setOpen(false)
    setQuery("")
  }

  const triggerText =
    value === "__mine"
      ? "Filtrer par utilisateur"
      : value === ""
        ? "Tous les utilisateurs"
        : getLabel(value)

  const itemClass =
    "flex h-9 w-full items-center gap-2 px-3 text-left text-sm hover:bg-accent hover:text-accent-foreground"

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setQuery("")
          setOpen((o) => !o)
        }}
        className={`flex h-8 w-64 items-center justify-between gap-2 rounded-md px-3 text-sm outline-none ${INPUT}`}
      >
        <span className="truncate">{triggerText}</span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </button>

      {open &&
        pos &&
        createPortal(
          <div
            ref={panelRef}
            style={{ left: pos.left, top: pos.top, bottom: pos.bottom }}
            className="fixed z-50 w-72 overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md"
          >
            <div className="flex items-center gap-2 border-b px-3">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Rechercher par nom ou matricule…"
                className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>

            <div role="listbox" className="max-h-72 overflow-y-auto">
              {!q && (
                <button
                  type="button"
                  role="option"
                  aria-selected={value === ""}
                  className={itemClass}
                  onClick={() => choose("")}
                >
                  <span className="flex-1 truncate">Tous les utilisateurs</span>
                  {value === "" && <Check className="size-4 shrink-0" />}
                </button>
              )}

              {filtered.map((o) => (
                <button
                  key={o.numero}
                  type="button"
                  role="option"
                  aria-selected={value === o.numero}
                  className={itemClass}
                  onClick={() => choose(o.numero)}
                >
                  <span className="flex-1 truncate">{getLabel(o.numero)}</span>
                  {showTokens && (
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatCompact(o.tokens)}
                    </span>
                  )}
                  {value === o.numero && <Check className="size-4 shrink-0" />}
                </button>
              ))}

              {filtered.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">
                  Aucun utilisateur trouvé
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}

// ─── Composant principal ──────────────────────────────────────────────────────

export const ConsommationSection = () => {
  const isExpertV2 = useAuthStore((state) => state.user?.role === "expert_v2")
  const [dateDebut, setDateDebut] = useState("")
  const [dateFin, setDateFin] = useState("")
  const [activePreset, setActivePreset] = useState<PresetKey>("all")
  // false = consommation totale (tous les utilisateurs) ; true = "mes consommations"
  const [onlyMine, setOnlyMine] = useState(false)
  // "" = tous les utilisateurs ; sinon numéro de l'utilisateur ciblé
  const [selectedUser, setSelectedUser] = useState("")

  const dateError = Boolean(dateDebut && dateFin && dateDebut > dateFin)

  const {
    data: rawData = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["consommations", dateDebut, dateFin, onlyMine],
    queryFn: () =>
      fetchConsommations(
        dateDebut || undefined,
        dateFin || undefined,
        onlyMine
      ),
    enabled: !dateError,
  })

  // Noms des utilisateurs (matricule = numero). /users est réservé aux
  // admins/experts : en cas d'échec (403…), on retombe sur le seul matricule.
  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: fetchUsers,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })

  const nameByNumero = useMemo(() => {
    const map = new Map<string, string>()
    for (const u of users) {
      if (!isExpertV2 && u.role === "expert_v2") continue
      if (u.username?.trim()) map.set(u.numero, u.username.trim())
    }
    return map
  }, [users, isExpertV2])

  // "Nom - Matricule" si le nom est connu, sinon "Matricule".
  const userLabel = (numero: string) => {
    const name = nameByNumero.get(numero)
    return name ? `${name} - ${numero}` : numero
  }

  // Filtrage côté client en filet de sécurité (si l'API ne filtre pas).
  const dateFiltered = useMemo(
    () => filterByDateRange(rawData, dateDebut, dateFin),
    [rawData, dateDebut, dateFin]
  )

  // Liste des utilisateurs présents sur la période (triés par consommation
  // décroissante). L'utilisateur sélectionné reste toujours dans la liste,
  // même s'il n'a aucun appel sur la période courante.
  const userOptions = useMemo(() => {
    const totals = new Map<string, number>()
    for (const c of dateFiltered) {
      totals.set(c.numero, (totals.get(c.numero) ?? 0) + c.input + c.output)
    }
    // Masquer Expert V2 également du sélecteur, même à zéro token.
    // Le backend est l'autorité sur les données, ce filtrage est purement UI.
    const hiddenNumeros = new Set(
      isExpertV2
        ? []
        : users.filter((u) => u.role === "expert_v2").map((u) => u.numero)
    )
    for (const numero of hiddenNumeros) totals.delete(numero)
    // On ajoute les utilisateurs connus (même sans appel sur la période) pour
    // pouvoir aussi les choisir depuis la vue « Mes consommations ».
    for (const numero of nameByNumero.keys()) {
      if (!totals.has(numero)) totals.set(numero, 0)
    }
    if (
      selectedUser &&
      !hiddenNumeros.has(selectedUser) &&
      !totals.has(selectedUser)
    )
      totals.set(selectedUser, 0)
    return Array.from(totals.entries())
      .map(([numero, tokens]) => ({ numero, tokens }))
      .sort((a, b) => b.tokens - a.tokens || a.numero.localeCompare(b.numero))
  }, [dateFiltered, selectedUser, nameByNumero, users, isExpertV2])

  const data = useMemo(
    () =>
      selectedUser
        ? dateFiltered.filter((c) => c.numero === selectedUser)
        : dateFiltered,
    [dateFiltered, selectedUser]
  )

  const totalInput = data.reduce((s: number, c: Consommation) => s + c.input, 0)
  const totalOutput = data.reduce(
    (s: number, c: Consommation) => s + c.output,
    0
  )
  const totalTokens = totalInput + totalOutput
  const chartData = useMemo(() => groupByDate(data), [data])

  const applyPreset = (preset: PresetKey) => {
    setActivePreset(preset)
    if (preset === "all") {
      setDateDebut("")
      setDateFin("")
      return
    }
    const { debut, fin } = presetRange(preset)
    setDateDebut(debut)
    setDateFin(fin)
  }

  const handleManualChange = (setter: (v: string) => void) => (v: string) => {
    setActivePreset("all")
    setter(v)
  }

  const resetFilters = () => {
    applyPreset("all")
    setSelectedUser("")
  }

  const setScope = (mine: boolean) => {
    setOnlyMine(mine)
    // Le filtre par utilisateur n'a de sens qu'en vue "tous les utilisateurs".
    setSelectedUser("")
  }

  const hasFilter = Boolean(dateDebut || dateFin || selectedUser)

  const inputPct =
    totalTokens > 0 ? Math.round((totalInput / totalTokens) * 100) : 0
  const outputPct =
    totalTokens > 0 ? Math.round((totalOutput / totalTokens) * 100) : 0

  const presets: { key: PresetKey; label: string }[] = [
    { key: "7d", label: "7 jours" },
    { key: "30d", label: "30 jours" },
    { key: "90d", label: "90 jours" },
    { key: "all", label: "Tout" },
  ]

  const toggleClass = (active: boolean) => (active ? BTN_PRIMARY : BTN_OUTLINE)

  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto bg-background p-6 sm:p-8">
      {/* ── Titre ── */}
      <div className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Gauge className="size-5" />
        </span>
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Consommation</h1>
          <p className="text-sm text-muted-foreground">
            {onlyMine
              ? "Suivi de vos tokens utilisés par les appels au modèle"
              : selectedUser
                ? `Suivi des tokens utilisés par ${userLabel(selectedUser)}`
                : "Suivi des tokens utilisés par tous les utilisateurs"}
          </p>
        </div>
      </div>

      {/* ── Filtres ── */}
      <Card className="gap-4 py-5">
        <CardHeader className="pb-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2 text-sm font-medium">
              <CalendarRange className="size-4 text-muted-foreground" />
              Filtres
            </CardTitle>
            {hasFilter && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="text-muted-foreground"
              >
                <RotateCcw />
                Réinitialiser
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            {/* Portée */}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                aria-pressed={onlyMine}
                className={toggleClass(onlyMine)}
                onClick={() => setScope(true)}
              >
                <User />
                Mes consommations
              </Button>
              <UserFilter
                options={userOptions}
                value={onlyMine ? "__mine" : selectedUser}
                showTokens={!onlyMine}
                getLabel={userLabel}
                onChange={(v) => {
                  // Choisir une option (y compris « Tous ») quitte la vue
                  // « Mes consommations ».
                  setOnlyMine(false)
                  setSelectedUser(v)
                }}
              />
            </div>

            {/* Périodes rapides */}
            <div className="flex flex-wrap gap-2">
              {presets.map((p) => (
                <Button
                  key={p.key}
                  type="button"
                  size="sm"
                  aria-pressed={activePreset === p.key}
                  className={toggleClass(activePreset === p.key)}
                  onClick={() => applyPreset(p.key)}
                >
                  {p.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-4">
            <div className="grid gap-2">
              <Label htmlFor="date-debut">Date de début</Label>
              <Input
                id="date-debut"
                type="date"
                value={dateDebut}
                max={dateFin || undefined}
                onChange={(e) =>
                  handleManualChange(setDateDebut)(e.target.value)
                }
                className={`h-9 w-44 ${INPUT}`}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="date-fin">Date de fin</Label>
              <Input
                id="date-fin"
                type="date"
                value={dateFin}
                min={dateDebut || undefined}
                onChange={(e) => handleManualChange(setDateFin)(e.target.value)}
                className={`h-9 w-44 ${INPUT}`}
              />
            </div>
            {hasFilter && !dateError && (
              <p className="pb-2 text-xs text-muted-foreground">
                {data.length} résultat{data.length !== 1 ? "s" : ""} pour les
                filtres sélectionnés
              </p>
            )}
          </div>

          {dateError && (
            <p role="alert" className="text-xs font-medium text-destructive">
              La date de début doit être antérieure ou égale à la date de fin.
            </p>
          )}
        </CardContent>
      </Card>

      {/* ── Cartes résumé ── */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error instanceof Error ? error.message : "Erreur lors du chargement"}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title={
              onlyMine
                ? "Mes tokens"
                : selectedUser
                  ? `Tokens de ${userLabel(selectedUser)}`
                  : "Total tokens"
            }
            icon={<Coins />}
            value={formatCompact(totalTokens)}
            full={formatNumber(totalTokens)}
          >
            <p className="text-xs text-muted-foreground">
              {data.length} appel{data.length !== 1 ? "s" : ""}
            </p>
          </StatCard>

          <StatCard
            title="Tokens entrants"
            icon={<ArrowDownRight />}
            value={formatCompact(totalInput)}
            full={formatNumber(totalInput)}
            valueClass="text-chart-1"
          >
            <ShareBar pct={inputPct} barClass="bg-chart-1" />
          </StatCard>

          <StatCard
            title="Tokens sortants"
            icon={<ArrowUpRight />}
            value={formatCompact(totalOutput)}
            full={formatNumber(totalOutput)}
            valueClass="text-chart-2"
          >
            <ShareBar pct={outputPct} barClass="bg-chart-2" />
          </StatCard>
        </div>
      )}

      {/* ── Graphique ── */}
      {!isLoading && !isError && chartData.length > 0 && (
        <Card className="gap-4 py-5">
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium">
              Consommation par date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart
                data={chartData}
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
              >
                <defs>
                  {(["input", "output"] as const).map((k) => (
                    <linearGradient
                      key={k}
                      id={`fill-${k}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        style={{ stopColor: seriesColor[k] }}
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        style={{ stopColor: seriesColor[k] }}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "var(--muted-foreground)" }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompact(v)}
                  width={44}
                />
                <Tooltip content={<ConsommationTooltip />} />
                <Legend
                  formatter={(value: string) => seriesLabel[value] ?? value}
                />
                <Area
                  type="monotone"
                  dataKey="input"
                  stroke={seriesColor.input}
                  strokeWidth={2}
                  fill="url(#fill-input)"
                  activeDot={{ r: 4 }}
                />
                <Area
                  type="monotone"
                  dataKey="output"
                  stroke={seriesColor.output}
                  strokeWidth={2}
                  fill="url(#fill-output)"
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {!isLoading && !isError && chartData.length === 0 && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
            <div className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CalendarRange className="size-5" />
            </div>
            <p className="text-sm font-medium">Aucune consommation</p>
            <p className="text-sm text-muted-foreground">
              Aucun appel enregistré sur cette période.
            </p>
            {hasFilter && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={`mt-2 ${BTN_OUTLINE}`}
                onClick={resetFilters}
              >
                Réinitialiser les filtres
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
