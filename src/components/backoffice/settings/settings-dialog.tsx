import { ResetSection } from "@/components/backoffice/settings/reset-section"
import { useAuthStore } from "@/store/useAuthStore"
import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  PaletteIcon,
  FilesIcon,
  ChatTextIcon,
  BracketsCurlyIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  XIcon,
  CheckCircleIcon,
  WarningCircleIcon,
  FloppyDiskIcon,
  ArrowCounterClockwiseIcon,
  ClockCounterClockwiseIcon,
  CaretDownIcon,
  InfoIcon,
  SunIcon,
  MoonIcon,
  MonitorIcon,
  CheckIcon,
  ShieldCheckIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"
import { COLOR_THEMES, type ThemePreview } from "@/lib/color-themes"
import { useColorThemeStore } from "@/store/color-theme-store"
import { useChatbotIconStore } from "@/store/chatbot-icon-store"
import { CHATBOT_ICON_VARIANTS } from "@/components/backoffice/chatbot/icons"
import {
  fetchDocuments,
  fetchOrphanDocuments,
  deleteOrphanDocument,
  fetchAccess,
  updateAccessRequest,
  type DocumentType,
} from "@/api/api"
import { useAccess, ACCESS_QUERY_KEY } from "@/hooks/use-access"
import { modelesApi, type ModelUsage, type ModeleChange } from "@/api/modeles"
import {
  aiQuotaApi,
  type AiCycle,
  type AiScope,
  type AiKind,
} from "@/api/llm-quota"
import {
  promptsApi,
  type PromptEntry,
  type PromptVersion,
  type PromptName,
} from "@/api/prompts"

// ─── Contrôle d'accès par rôle ──────────────────────────────────────────────
// Les droits viennent de la matrice en base (hook useAccess) ; `roles` ci-dessous
// est documentaire : le hook refuse toute permission absente de la matrice.
type Role = "normal" | "admin" | "expert"

// ─── Sections affichées dans la sidebar du dialog ───────────────────────────
// Volontairement réduit par rapport aux paramètres de Claude.ai : seules les
// sections pertinentes pour ce projet sont gardées.
// L'ordre du tableau = l'ordre dans la sidebar.
type SettingsSectionId =
  "apparence" | "documents" | "prompt" | "env" | "acces" | "reset" | "quota"

const SETTINGS_SECTIONS: {
  id: SettingsSectionId
  label: string
  /** Titre affiché dans l'en-tête si différent du libellé de la sidebar. */
  title?: string
  description: string
  icon: React.ReactNode
  /** Rôles autorisés à voir cette section. */
  roles: Role[]
}[] = [
  {
    id: "apparence",
    label: "Apparence",
    description: "Personnalisez le mode, les couleurs et l’icône du chatbot.",
    roles: ["normal", "admin", "expert"],
    icon: <PaletteIcon className="size-4" />,
  },
  {
    id: "documents",
    label: "Documents",
    description:
      "Gérez les documents téléversés et leur inclusion dans le RAG.",
    roles: ["admin", "expert"],
    icon: <FilesIcon className="size-4" />,
  },
  {
    id: "prompt",
    label: "Prompt RAG",
    title: "Prompt système du RAG",
    description:
      "Définit la façon dont l'assistant répond à partir de vos documents.",
    roles: ["expert"],
    icon: <ChatTextIcon className="size-4" />,
  },
  {
    id: "env",
    label: "Modèles",
    title: "Modèles",
    description: "Configuration des modèles IA (OpenRouter et Ollama).",
    roles: ["expert"],
    icon: <BracketsCurlyIcon className="size-4" />,
  },
  {
    id: "acces",
    label: "Gestion des rôles",
    title: "Gestion des rôles et permissions",
    description:
      "Définissez ce que chaque type d'utilisateur peut voir et utiliser.",
    roles: ["expert"],
    icon: <ShieldCheckIcon className="size-4" />,
  },
  {
    id: "reset",
    label: "Réinitialisation",
    title: "Réinitialisation des données",
    description: "Suppression contrôlée des données PostgreSQL et ChromaDB.",
    roles: ["expert"],
    icon: <TrashIcon className="size-4" />,
  },
  {
    id: "quota",
    label: "Seuils de régression IA",
    title: "Seuils de régression IA",
    description:
      "Gestion des cycles LLM et VLM et des compteurs par utilisateur.",
    roles: ["expert"],
    icon: <ArrowCounterClockwiseIcon className="size-4" />,
  },
]

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { canAccess } = useAccess()
  const [activeSection, setActiveSection] =
    React.useState<SettingsSectionId>("apparence")

  // Sections visibles pour le rôle courant (ordre conservé).
  const currentRole = useAuthStore((state) => state.user?.role)
  const visibleSections = React.useMemo(
    () =>
      SETTINGS_SECTIONS.filter((s) =>
        s.id === "reset"
          ? currentRole === "expert_v2"
          : (s.id !== "acces" || currentRole === "expert_v2") &&
            canAccess(`settings:${s.id}`, s.roles)
      ),
    [canAccess, currentRole]
  )
  const canSee = (id: SettingsSectionId) =>
    visibleSections.some((s) => s.id === id)

  // Si la section active n'est plus autorisée (changement de rôle,
  // déconnexion…), on retombe sur la première section visible.
  const current =
    visibleSections.find((s) => s.id === activeSection) ?? visibleSections[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mobile : colonne (navigation horizontale en haut, contenu dessous).
          ≥ md : sidebar à gauche, contenu à droite. */}
      <DialogContent
        showCloseButton={false}
        className={cn(
          "flex h-[90dvh] max-h-[720px] w-[calc(100%-1rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl md:h-[640px] md:flex-row",
          `[&_[data-slot=input]]:min-h-9 [&_[data-slot=input]]:border-2 [&_[data-slot=input]]:border-foreground/35 [&_[data-slot=input]]:bg-card [&_[data-slot=input]]:text-foreground [&_[data-slot=input]]:shadow-sm [&_[data-slot=input]]:transition-colors [&_[data-slot=input]]:focus-visible:border-primary [&_[data-slot=input]]:focus-visible:ring-2 [&_[data-slot=input]]:focus-visible:ring-primary/25 [&_[data-slot=input]]:disabled:cursor-not-allowed [&_[data-slot=input]]:disabled:opacity-65 [&_[data-slot=select-trigger]]:min-h-9 [&_[data-slot=select-trigger]]:border-2 [&_[data-slot=select-trigger]]:border-foreground/35 [&_[data-slot=select-trigger]]:bg-card [&_[data-slot=select-trigger]]:text-foreground [&_[data-slot=select-trigger]]:shadow-sm [&_[data-slot=select-trigger]]:transition-colors [&_[data-slot=select-trigger]]:focus-visible:border-primary [&_[data-slot=select-trigger]]:focus-visible:ring-2 [&_[data-slot=select-trigger]]:focus-visible:ring-primary/25 [&_[data-slot=select-trigger]]:disabled:cursor-not-allowed [&_[data-slot=select-trigger]]:disabled:opacity-65 [&_[data-slot=select-trigger]:not(:disabled)]:cursor-pointer [&_[data-slot=textarea]]:min-h-9 [&_[data-slot=textarea]]:border-2 [&_[data-slot=textarea]]:border-foreground/35 [&_[data-slot=textarea]]:bg-card [&_[data-slot=textarea]]:text-foreground [&_[data-slot=textarea]]:shadow-sm [&_[data-slot=textarea]]:transition-colors [&_[data-slot=textarea]]:focus-visible:border-primary [&_[data-slot=textarea]]:focus-visible:ring-2 [&_[data-slot=textarea]]:focus-visible:ring-primary/25 [&_[data-slot=textarea]]:disabled:cursor-not-allowed [&_[data-slot=textarea]]:disabled:opacity-65`
        )}
      >
        <DialogTitle className="sr-only">Paramètres</DialogTitle>
        <DialogDescription className="sr-only">
          Gérez les paramètres de l'application.
        </DialogDescription>

        {/* ── Navigation ── */}
        <nav
          aria-label="Sections des paramètres"
          className="flex shrink-0 gap-1 overflow-x-auto border-b border-sidebar-border bg-sidebar p-2 text-sidebar-foreground md:w-60 md:flex-col md:overflow-x-visible md:overflow-y-auto md:border-r md:border-b-0 md:p-3"
        >
          <p className="hidden px-2 pt-1 pb-2 text-sm font-medium text-sidebar-foreground md:block">
            Paramètres
          </p>
          {visibleSections.map((section) => (
            <Button
              key={section.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveSection(section.id)}
              aria-current={current?.id === section.id ? "page" : undefined}
              className={cn(
                "shrink-0 cursor-pointer justify-start gap-2 border whitespace-nowrap",
                current?.id === section.id
                  ? "border-transparent bg-primary font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
                  : "border-transparent text-sidebar-foreground/80 hover:border-border"
              )}
            >
              {section.icon}
              {section.label}
            </Button>
          ))}
        </nav>

        {/* ── Contenu ── */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">
          <header className="flex items-start justify-between gap-4 border-b px-4 py-3 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold text-foreground">
                {current?.title ?? current?.label ?? "Paramètres"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {current?.description ?? "Aucune section disponible."}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => onOpenChange(false)}
              aria-label="Fermer les paramètres"
              className={cn("size-8 shrink-0", OUTLINE_BUTTON_CLASS)}
            >
              <XIcon className="size-4" />
            </Button>
          </header>

          {/* Toutes les sections restent montées (masquées si inactives) pour
              conserver les brouillons quand on change de section. */}
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            {/* Une section non autorisée n'est jamais montée : ses composants
                (et leurs requêtes API) ne s'exécutent donc pas. */}
            {canSee("apparence") && (
              <SectionPanel active={current?.id === "apparence"}>
                <ApparenceSection />
              </SectionPanel>
            )}
            {canSee("documents") && (
              <SectionPanel active={current?.id === "documents"}>
                <DocumentsSection />
              </SectionPanel>
            )}
            {canSee("prompt") && (
              <SectionPanel active={current?.id === "prompt"}>
                <PromptSection />
              </SectionPanel>
            )}
            {canSee("env") && (
              <SectionPanel active={current?.id === "env"}>
                <EnvSection />
              </SectionPanel>
            )}
            {canSee("acces") && (
              <SectionPanel active={current?.id === "acces"}>
                <AccesSection />
              </SectionPanel>
            )}
            {currentRole === "expert_v2" && (
              <SectionPanel active={current?.id === "reset"}>
                <ResetSection />
              </SectionPanel>
            )}
            {canSee("quota") && (
              <SectionPanel active={current?.id === "quota"}>
                <QuotaSettingsCard />
              </SectionPanel>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Utilitaires ─────────────────────────────────────────────────────────────

// Classes communes pour que les champs et les boutons se distinguent du texte :
// bordure contrastée + fond légèrement teinté (valable en clair et en sombre,
// y compris sur un fond de Card).
const FIELD_CLASS =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"

// Pied des AlertDialog : les deux boutons ont la même taille et le même
// espacement. `mt-0` neutralise la marge que certaines versions de shadcn
// ajoutent à AlertDialogCancel (c'est elle qui décalait les boutons). Sur
// mobile ils sont empilés pleine largeur, dès `sm` alignés à droite.
const ALERT_FOOTER_CLASS = "gap-2 sm:gap-2"
const ALERT_CANCEL_CLASS =
  "mt-0 w-full cursor-pointer border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground sm:mt-0 sm:w-auto"
const ALERT_ACTION_CLASS = "w-full sm:w-auto cursor-pointer"

const OUTLINE_BUTTON_CLASS =
  "cursor-pointer border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"

function SectionPanel({
  active,
  children,
}: {
  active: boolean
  children: React.ReactNode
}) {
  return (
    <div hidden={!active} className="space-y-6">
      {children}
    </div>
  )
}

/** Barre d'actions collée en bas de la zone de contenu pendant le défilement. */
// function StickyActionBar({ children }: { children: React.ReactNode }) {
//   return (
//     <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-wrap items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-6 sm:-mb-6 sm:px-6">
//       {children}
//     </div>
//   )
// }

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

type ThemeMode = "light" | "dark" | "system"

const THEME_MODES: {
  value: ThemeMode
  label: string
  icon: React.ReactNode
}[] = [
  { value: "light", label: "Clair", icon: <SunIcon className="size-4" /> },
  { value: "dark", label: "Sombre", icon: <MoonIcon className="size-4" /> },
  {
    value: "system",
    label: "Système",
    icon: <MonitorIcon className="size-4" />,
  },
]

function usePrefersDark(mode: ThemeMode): boolean {
  const [systemDark, setSystemDark] = React.useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  )
  React.useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    media.addEventListener("change", onChange)
    return () => media.removeEventListener("change", onChange)
  }, [])
  return mode === "dark" || (mode === "system" && systemDark)
}

/** Mini-aperçu d'un thème : sidebar, fond, titre (couleur primaire) et texte. */
function ThemeSwatch({ preview }: { preview: ThemePreview }) {
  return (
    <div
      className="flex h-16 overflow-hidden rounded-md border border-foreground/15"
      style={{ background: preview.background }}
      aria-hidden="true"
    >
      <div className="w-1/4" style={{ background: preview.sidebar }} />
      <div className="flex flex-1 flex-col justify-center gap-1.5 px-3">
        <div
          className="h-2 w-3/4 rounded-full"
          style={{ background: preview.primary }}
        />
        <div
          className="h-1.5 w-1/2 rounded-full opacity-60"
          style={{ background: preview.muted }}
        />
        <div
          className="h-4 w-10 rounded-sm"
          style={{ background: preview.primary }}
        />
      </div>
    </div>
  )
}

function ApparenceSection() {
  const { theme, setTheme } = useTheme()
  const colorTheme = useColorThemeStore((s) => s.colorTheme)
  const setColorTheme = useColorThemeStore((s) => s.setColorTheme)
  const iconVariant = useChatbotIconStore((s) => s.iconVariant)
  const setIconVariant = useChatbotIconStore((s) => s.setIconVariant)
  const isDark = usePrefersDark(theme)

  return (
    <>
      {/* ── Mode clair / sombre ── */}
      <Card>
        <CardHeader>
          <CardTitle>Mode d'affichage</CardTitle>
          <CardDescription>
            Choisissez entre le mode clair, le mode sombre ou suivez le réglage
            de votre système.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Mode d'affichage"
            className="inline-flex w-full gap-1 rounded-lg border border-foreground/20 bg-muted p-1 sm:w-auto"
          >
            {THEME_MODES.map((m) => {
              const active = theme === m.value
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setTheme(m.value)}
                  className={cn(
                    "flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none sm:flex-none",
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-foreground/70 hover:text-foreground"
                  )}
                >
                  {m.icon}
                  {m.label}
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* ── Palette de couleurs ── */}
      <Card>
        <CardHeader>
          <CardTitle>Couleurs du thème</CardTitle>
          <CardDescription>
            Personnalisez la palette de l'application. Elle s'applique en mode
            clair comme en mode sombre.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Couleurs du thème"
            className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3"
          >
            {COLOR_THEMES.map((t) => {
              const active = colorTheme === t.id
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setColorTheme(t.id)}
                  className={cn(
                    "group relative cursor-pointer space-y-2.5 rounded-lg border bg-card p-3 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                    active
                      ? "border-primary ring-2 ring-primary/25"
                      : "border-foreground/20 hover:border-foreground/40"
                  )}
                >
                  <ThemeSwatch
                    preview={isDark ? t.preview.dark : t.preview.light}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium">
                      {t.label}
                    </span>
                    {active && (
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <CheckIcon className="size-3" weight="bold" />
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* ── Variantes de forme du chatbot (sans couleur spécifique) ── */}
      <Card>
        <CardHeader>
          <CardTitle>Icône du chatbot</CardTitle>
          <CardDescription>
            Choisissez le design de l’assistant. Sa couleur suit automatiquement
            le thème actif. Le choix est conservé sur ce navigateur.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            role="radiogroup"
            aria-label="Design de l’icône du chatbot"
            className="grid grid-cols-2 gap-3 sm:grid-cols-4"
          >
            {CHATBOT_ICON_VARIANTS.map(
              ({ id, label, description, Component }) => {
                const active = iconVariant === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${label} — ${description}`}
                    onClick={() => setIconVariant(id)}
                    className={cn(
                      "relative flex cursor-pointer flex-col items-center gap-2 rounded-lg border bg-card px-2 py-4 text-center transition-colors focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
                      active
                        ? "border-primary ring-2 ring-primary/25"
                        : "border-foreground/20 hover:border-foreground/40"
                    )}
                  >
                    {active && (
                      <span className="absolute top-2 right-2 flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <CheckIcon className="size-3" weight="bold" />
                      </span>
                    )}
                    <span className="flex size-16 items-center justify-center rounded-xl bg-primary/10">
                      <Component className="size-12 text-primary" />
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {description}
                    </span>
                  </button>
                )
              }
            )}
          </div>
        </CardContent>
      </Card>
    </>
  )
}

// ─── Prompts versionnés et persistés dans PostgreSQL ────────────────────────

const PROMPT_GROUPS: { title: string; names: PromptName[] }[] = [
  { title: "RAG", names: ["rag", "no_context"] },
  { title: "Traitement documentaire", names: ["ocr", "chunking"] },
  { title: "Analyse juridique", names: ["summary", "keywords", "metadata"] },
]
const PROMPT_DESCRIPTIONS: Record<PromptName, string> = {
  rag: "Réponse avec documents pertinents. {context} reçoit les extraits récupérés.",
  no_context: "Réponse si aucun document pertinent n'est trouvé.",
  ocr: "Extraction du texte visible dans les pages ou images.",
  chunking: "Découpage du texte en chunks. {texte} contient le document.",
  summary: "Résumé juridique. {texte} contient le document.",
  keywords: "Extraction de mots-clés. {texte} et {nombre} sont injectés.",
  metadata:
    "Extraction des métadonnées juridiques. {texte} contient le document.",
}

function formatDateTime(value: string | null): string {
  if (!value) return "Défaut installé"
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  })
}

// Comparaison de deux versions : les tokens gardent les espaces et la ponctuation.
// Un second passage au caractère précise les modifications à l'intérieur des mots.
type PromptDiffPart = { type: "same" | "added" | "removed"; text: string }

function diffSequence(
  before: string[],
  after: string[],
  limit = 120000
): PromptDiffPart[] {
  // Conserver les sections identiques avant et après le changement.
  let prefix = 0
  while (
    prefix < before.length &&
    prefix < after.length &&
    before[prefix] === after[prefix]
  )
    prefix++
  let suffix = 0
  while (
    suffix < before.length - prefix &&
    suffix < after.length - prefix &&
    before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
  )
    suffix++
  const a = before.slice(prefix, before.length - suffix)
  const b = after.slice(prefix, after.length - suffix)
  const parts: PromptDiffPart[] = []
  const push = (type: PromptDiffPart["type"], text: string) => {
    if (!text) return
    const last = parts[parts.length - 1]
    if (last?.type === type) last.text += text
    else parts.push({ type, text })
  }
  push("same", before.slice(0, prefix).join(""))
  if (a.length && b.length && a.length * b.length <= limit) {
    const dp = Array.from(
      { length: a.length + 1 },
      () => new Uint32Array(b.length + 1)
    )
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        dp[i][j] =
          a[i] === b[j]
            ? dp[i + 1][j + 1] + 1
            : Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
    let i = 0,
      j = 0
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && a[i] === b[j]) {
        push("same", a[i])
        i++
        j++
      } else if (
        j < b.length &&
        (i === a.length || dp[i][j + 1] >= dp[i + 1][j])
      ) {
        push("added", b[j])
        j++
      } else {
        push("removed", a[i])
        i++
      }
    }
  } else {
    push("removed", a.join(""))
    push("added", b.join(""))
  }
  push("same", before.slice(before.length - suffix).join(""))
  return parts
}

function promptDiff(before: string, after: string): PromptDiffPart[] {
  const words = (text: string) =>
    text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? []
  const first = diffSequence(words(before), words(after))
  const result: PromptDiffPart[] = []
  const push = (type: PromptDiffPart["type"], text: string) => {
    if (!text) return
    const last = result[result.length - 1]
    if (last?.type === type) last.text += text
    else result.push({ type, text })
  }
  // Raffiner les substitutions contiguës pour marquer aussi les caractères.
  for (let i = 0; i < first.length; i++) {
    const part = first[i]
    const next = first[i + 1]
    if (
      next &&
      part.type !== "same" &&
      next.type !== "same" &&
      part.type !== next.type &&
      part.text.length * next.text.length <= 120000
    ) {
      const older = part.type === "removed" ? part.text : next.text
      const newer = part.type === "added" ? part.text : next.text
      for (const change of diffSequence(Array.from(older), Array.from(newer)))
        push(change.type, change.text)
      i++
    } else push(part.type, part.text)
  }
  return result
}

function PromptVersionDiff({
  before,
  after,
  fromVersion,
  toVersion,
}: {
  before: string
  after: string
  fromVersion: number | null
  toVersion: number
}) {
  const changes = React.useMemo(
    () => promptDiff(before, after),
    [before, after]
  )
  const additions = changes
    .filter((part) => part.type === "added")
    .reduce((sum, part) => sum + part.text.length, 0)
  const removals = changes
    .filter((part) => part.type === "removed")
    .reduce((sum, part) => sum + part.text.length, 0)
  return (
    <div
      className="mt-2 w-full rounded-md border bg-background"
      aria-label={`Différences de la version ${toVersion}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
        <span>
          Comparaison{" "}
          {fromVersion === null ? "avec un texte vide" : `v${fromVersion}`} →{" "}
          {toVersion === 0 ? "Défaut" : `v${toVersion}`}
        </span>
        <span>
          <span className="font-medium text-emerald-700 dark:text-emerald-400">
            +{additions}
          </span>
          {" · "}
          <span className="font-medium text-red-700 dark:text-red-400">
            −{removals}
          </span>{" "}
          caractères
        </span>
      </div>
      <div className="max-h-80 overflow-auto p-3 font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">
        {changes.map((part, index) => (
          <span
            key={index}
            className={
              part.type === "added"
                ? "rounded-sm bg-emerald-200 text-emerald-950 dark:bg-emerald-800/70 dark:text-emerald-100"
                : part.type === "removed"
                  ? "rounded-sm bg-red-200 text-red-950 line-through dark:bg-red-800/70 dark:text-red-100"
                  : ""
            }
          >
            {part.text}
          </span>
        ))}
      </div>
      <div className="flex gap-4 border-t px-3 py-2 text-xs text-muted-foreground">
        <span>
          <span className="mr-1 rounded-sm bg-emerald-200 px-1 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-100">
            Ajout
          </span>{" "}
          vert
        </span>
        <span>
          <span className="mr-1 rounded-sm bg-red-200 px-1 text-red-950 line-through dark:bg-red-800 dark:text-red-100">
            Retrait
          </span>{" "}
          rouge
        </span>
      </div>
    </div>
  )
}

function PromptSection() {
  const {
    data: entries = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["prompts"],
    queryFn: promptsApi.list,
    staleTime: 0,
    refetchOnMount: "always",
  })

  if (isLoading)
    return (
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-72 w-full" />
      </div>
    )
  if (error)
    return (
      <Alert variant="destructive">
        <WarningCircleIcon />
        <AlertDescription>
          Impossible de charger les prompts depuis PostgreSQL.{" "}
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Réessayer
          </Button>
        </AlertDescription>
      </Alert>
    )

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h3 className="text-lg font-semibold">Prompts IA</h3>
        <p className="text-sm text-muted-foreground">
          Les sept prompts sont affichés ci-dessous, regroupés par
          fonctionnalité. Chaque enregistrement crée une version SQL ; restaurer
          une version en crée une nouvelle.
        </p>
      </div>
      {PROMPT_GROUPS.map((group) => (
        <section
          key={group.title}
          className="space-y-3"
          aria-label={group.title}
        >
          <h4 className="border-b pb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            {group.title}
          </h4>
          <div className="space-y-4">
            {group.names.map((name) => {
              const entry = entries.find((e) => e.key === name)
              return entry ? <PromptEditor key={name} entry={entry} /> : null
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

function PromptEditor({ entry }: { entry: PromptEntry }) {
  const queryClient = useQueryClient()
  const promptName = entry.key
  const history = entry.history ?? []
  const activeEntry = history.find((v) => v.is_active)
  const activeContent = activeEntry?.content ?? ""
  const activeVersion = activeEntry?.version
  const [draft, setDraft] = React.useState<string | undefined>(undefined)
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [comparedVersion, setComparedVersion] = React.useState<number | null>(
    null
  )
  const [versionARestaurer, setVersionARestaurer] =
    React.useState<PromptVersion | null>(null)
  const [savedVersion, setSavedVersion] = React.useState<number | null>(null)
  const [requestError, setRequestError] = React.useState<string | null>(null)

  const value = draft ?? activeContent
  const isDirty = draft !== undefined && draft !== activeContent
  const missing = (entry.required ?? []).filter(
    (p) => !value.includes(`{${p}}`)
  )
  const canSave = isDirty && missing.length === 0 && value.trim().length > 0

  const saveMutation = useMutation({
    mutationFn: (content: string) => promptsApi.save(promptName, content),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["prompts"] })
      setDraft(undefined)
      setSavedVersion(result.version)
      setRequestError(null)
    },
    onError: (err) => setRequestError(explainPromptError(err)),
  })
  const restoreMutation = useMutation({
    mutationFn: (version: number) => promptsApi.restore(promptName, version),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["prompts"] })
      setDraft(undefined)
      setVersionARestaurer(null)
      setSavedVersion(result.version)
      setRequestError(null)
    },
    onError: (err) => {
      setVersionARestaurer(null)
      setRequestError(explainPromptError(err))
    },
  })

  function handleSave() {
    if (canSave && !saveMutation.isPending && !restoreMutation.isPending) {
      setRequestError(null)
      saveMutation.mutate(value)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault()
      handleSave()
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{entry.label}</CardTitle>
        <CardDescription>{PROMPT_DESCRIPTIONS[promptName]}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={value}
          onChange={(e) => {
            setDraft(e.target.value)
            setSavedVersion(null)
          }}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          aria-label={`Prompt ${entry.label}`}
          aria-invalid={missing.length > 0}
          disabled={saveMutation.isPending || restoreMutation.isPending}
          className={cn(
            FIELD_CLASS,
            "max-h-[60dvh] min-h-48 resize-y font-mono text-sm leading-relaxed"
          )}
        />
        {missing.length > 0 && (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertDescription>
              Variables obligatoires :{" "}
              {missing.map((name) => `{${name}}`).join(", ")}
            </AlertDescription>
          </Alert>
        )}
        <p className="text-xs text-muted-foreground">
          Pour écrire des accolades JSON littérales, utilise <code>{"{{"}</code>{" "}
          et <code>{"}}"}</code>.
        </p>
        {requestError && (
          <Alert variant="destructive">
            <WarningCircleIcon />
            <AlertDescription>{requestError}</AlertDescription>
          </Alert>
        )}
        <Collapsible open={historyOpen} onOpenChange={setHistoryOpen}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium">
              <ClockCounterClockwiseIcon className="size-4" /> Historique des
              versions
              <span className="text-xs font-normal text-muted-foreground">
                ({history.length})
              </span>
            </div>
            <CollapsibleTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={OUTLINE_BUTTON_CLASS}
              >
                <CaretDownIcon className="size-4" />
                {historyOpen ? "Masquer" : "Afficher"}
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent className="pt-3">
            <ul className="max-h-[32rem] divide-y overflow-y-auto rounded-lg border">
              {history.map((v) => {
                const previous = [...history]
                  .filter((candidate) => candidate.version < v.version)
                  .sort((a, b) => b.version - a.version)[0]
                const showDiff = comparedVersion === v.version
                return (
                  <li key={v.version} className="px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-medium">
                        {v.version === 0 ? "Défaut" : `v${v.version}`}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground">
                        {formatDateTime(v.created_at)}
                        {v.created_by ? ` · utilisateur #${v.created_by}` : ""}
                      </span>
                      {v.is_active && <Badge>Active</Badge>}
                      <Button
                        type="button"
                        size="sm"
                        variant={showDiff ? "secondary" : "outline"}
                        className={showDiff ? undefined : OUTLINE_BUTTON_CLASS}
                        aria-expanded={showDiff}
                        onClick={() =>
                          setComparedVersion(showDiff ? null : v.version)
                        }
                      >
                        {showDiff ? "Masquer diff" : "Diff"}
                      </Button>
                      {!v.is_active && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className={OUTLINE_BUTTON_CLASS}
                            onClick={() => {
                              setDraft(v.content)
                              setSavedVersion(null)
                            }}
                          >
                            Voir
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className={OUTLINE_BUTTON_CLASS}
                            onClick={() => setVersionARestaurer(v)}
                          >
                            Restaurer
                          </Button>
                        </>
                      )}
                    </div>
                    {showDiff && (
                      <PromptVersionDiff
                        before={previous?.content ?? ""}
                        after={v.content}
                        fromVersion={previous?.version ?? null}
                        toVersion={v.version}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          </CollapsibleContent>
        </Collapsible>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">
            {savedVersion !== null
              ? `Version v${savedVersion} enregistrée · `
              : ""}
            {activeVersion !== undefined
              ? activeVersion === 0
                ? "Défaut installé"
                : `Version active : v${activeVersion}`
              : ""}{" "}
            · {value.length} caractères
          </span>
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {isDirty && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={OUTLINE_BUTTON_CLASS}
                onClick={() => {
                  setDraft(undefined)
                  setSavedVersion(null)
                }}
              >
                <ArrowCounterClockwiseIcon className="size-4" />
                Annuler les modifications
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="default"
              className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
              onClick={handleSave}
              disabled={
                !canSave || saveMutation.isPending || restoreMutation.isPending
              }
            >
              <FloppyDiskIcon className="size-4" />
              {saveMutation.isPending ? "Enregistrement…" : "Enregistrer"}
            </Button>
          </div>
        </div>
      </CardContent>
      <AlertDialog
        open={versionARestaurer !== null}
        onOpenChange={(open) => {
          if (!open) setVersionARestaurer(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurer cette version ?</AlertDialogTitle>
            <AlertDialogDescription>
              Une nouvelle version sera créée pour « {entry.label} » avec le
              contenu de{" "}
              {versionARestaurer?.version === 0
                ? "la configuration par défaut"
                : `v${versionARestaurer?.version}`}
              .{isDirty ? " Le brouillon sera abandonné." : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={ALERT_FOOTER_CLASS}>
            <AlertDialogCancel className={ALERT_CANCEL_CLASS}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className={ALERT_ACTION_CLASS}
              disabled={restoreMutation.isPending}
              onClick={(e) => {
                e.preventDefault()
                if (versionARestaurer)
                  restoreMutation.mutate(versionARestaurer.version)
              }}
            >
              {restoreMutation.isPending ? "Restauration…" : "Restaurer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}

function explainPromptError(error: unknown): string {
  const response = error as { response?: { data?: { detail?: string } } }
  return (
    response?.response?.data?.detail ??
    "Impossible de sauvegarder le prompt. Vérifiez la connexion et vos permissions."
  )
}

// ─── Modèles réellement persistés dans PostgreSQL ──────────────────────────

function LlmProviderCard() {
  const { canAccess } = useAccess()
  const client = useQueryClient()
  const canRead = canAccess("settings:env", ["expert"])
  const {
    data: stored = [],
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["modeles"],
    queryFn: modelesApi.list,
    enabled: canRead,
  })
  const { data: activeStatuses = [] } = useQuery({
    queryKey: ["active-model-status"],
    queryFn: modelesApi.activeStatuses,
    enabled: canRead,
    refetchInterval: 10000,
  })
  const statusQuery = useQuery({
    queryKey: ["openrouter-key-status"],
    queryFn: modelesApi.openrouterStatus,
    enabled: canRead,
  })
  const [openrouterDraft, setOpenrouterDraft] = React.useState("")
  const [showKey, setShowKey] = React.useState(false)
  const [drafts, setDrafts] = React.useState<
    Partial<Record<ModelUsage, Partial<ModeleChange>>>
  >({})
  const [tabs, setTabs] = React.useState<{ llm: string; vlm: string }>({
    llm: "chat",
    vlm: "vision",
  })
  const [confirmEmbedding, setConfirmEmbedding] = React.useState(false)
  const [feedback, setFeedback] = React.useState<string | null>(null)
  const [testMessage, setTestMessage] = React.useState<Record<string, string>>(
    {}
  )
  const changes = React.useMemo(() => {
    const result: Partial<Record<ModelUsage, ModeleChange>> = {}
    for (const row of stored) {
      const item = drafts[row.usage]
      const cfg = {
        provider: item?.provider ?? row.provider,
        model_id: (item?.model_id ?? row.model_id).trim(),
        api_url: (item?.api_url ?? row.api_url).trim(),
      }
      if (
        cfg.provider !== row.provider ||
        cfg.model_id !== row.model_id ||
        cfg.api_url !== row.api_url
      )
        result[row.usage] = cfg
    }
    return result
  }, [stored, drafts])
  const keySave = useMutation({
    mutationFn: modelesApi.saveOpenrouterKey,
    onSuccess: async () => {
      setOpenrouterDraft("")
      setShowKey(false)
      setFeedback("Clé OpenRouter enregistrée et chiffrée.")
      await client.invalidateQueries({ queryKey: ["openrouter-key-status"] })
    },
    onError: (error: unknown) => {
      const response = (error as { response?: { data?: { detail?: unknown } } })
        ?.response
      const detail = response?.data?.detail
      const message =
        typeof detail === "string"
          ? detail
          : Array.isArray(detail)
            ? detail
                .map(
                  (item: { msg?: string }) =>
                    item.msg ?? "Validation incorrecte"
                )
                .join(" ; ")
            : "Vérifiez les paramètres de chiffrement du backend et le format de la clé."
      setFeedback(`Erreur lors de l'enregistrement de la clé : ${message}`)
    },
  })
  const save = useMutation({
    mutationFn: ({
      usage,
      confirmed,
    }: {
      usage: ModelUsage
      confirmed: boolean
    }) => modelesApi.saveAll({ [usage]: changes[usage] }, confirmed),
    onSuccess: async (_, vars) => {
      setFeedback("Modèle enregistré.")
      setDrafts((p) => {
        const next = { ...p }
        delete next[vars.usage]
        return next
      })
      await client.invalidateQueries({ queryKey: ["modeles"] })
      await client.invalidateQueries({ queryKey: ["rag-reindex-status"] })
    },
    onError: () => setFeedback("Impossible d'enregistrer ce modèle."),
  })
  const test = useMutation({
    mutationFn: ({
      usage,
      config,
    }: {
      usage: ModelUsage
      config: ModeleChange
    }) => modelesApi.test(usage, config),
    onSuccess: (r, args) =>
      setTestMessage((p) => ({
        ...p,
        [args.usage]: `Connexion réussie · ${r.elapsed_ms} ms`,
      })),
    onError: (_, args) =>
      setTestMessage((p) => ({
        ...p,
        [args.usage]: "Échec du test de connexion.",
      })),
  })
  const updateField = (
    usage: ModelUsage,
    field: keyof ModeleChange,
    value: string
  ) => {
    setDrafts((p) => ({ ...p, [usage]: { ...p[usage], [field]: value } }))
    setFeedback(null)
  }
  const cards: { title: string; usages: ModelUsage[]; tab?: "llm" | "vlm" }[] =
    [
      { title: "LLM", usages: ["chat", "regression"], tab: "llm" },
      { title: "VLM", usages: ["vision", "vision_regression"], tab: "vlm" },
      { title: "Embedding", usages: ["embedding"] },
      { title: "Chunking", usages: ["chunking"] },
    ]
  const validConfig = (cfg: ModeleChange) => {
    if (!/^[A-Za-z0-9._:/+-]{3,255}$/.test(cfg.model_id)) return false
    try {
      const url = new URL(cfg.api_url)
      return (
        Boolean(url.hostname) &&
        !url.username &&
        !url.password &&
        !url.hash &&
        (cfg.provider === "ollama"
          ? ["http:", "https:"].includes(url.protocol)
          : url.protocol === "https:" && url.hostname === "openrouter.ai")
      )
    } catch {
      return false
    }
  }
  if (!canRead) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Modèles</CardTitle>
        <CardDescription>
          Configuration des fournisseurs et des modèles IA.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && (
          <p className="text-sm text-muted-foreground">
            Chargement des modèles…
          </p>
        )}
        {isError && (
          <p role="alert" className="text-sm text-destructive">
            Impossible de charger les modèles.
          </p>
        )}
        <div className="space-y-3 rounded-lg border border-foreground/20 bg-card/60 p-4">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="openrouter-secret">Clé API OpenRouter</Label>
            <Badge variant="outline">
              {statusQuery.data?.configured ? "Configurée" : "Non configurée"}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Clé stockée chiffrée dans PostgreSQL. La clé déjà enregistrée n'est
            pas affichable ; le bouton œil concerne la nouvelle saisie
            uniquement.
          </p>
          <div className="flex items-center gap-2">
            <Input
              id="openrouter-secret"
              type={showKey ? "text" : "password"}
              value={openrouterDraft}
              onChange={(e) => setOpenrouterDraft(e.target.value)}
              autoComplete="new-password"
              placeholder="Nouvelle clé (laisser vide pour conserver)"
              className={cn(FIELD_CLASS, "min-w-0 flex-1 font-mono")}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowKey((v) => !v)}
              aria-label={showKey ? "Masquer la saisie" : "Afficher la saisie"}
            >
              {showKey ? "Masquer" : "Afficher"}
            </Button>
          </div>
          <div className="flex justify-end">
            <Button
              variant="default"
              className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
              disabled={
                openrouterDraft.trim().length === 0 || keySave.isPending
              }
              onClick={() => keySave.mutate(openrouterDraft)}
            >
              Enregistrer la clé
            </Button>
          </div>
        </div>
        {cards.map((card) => {
          const usage = card.tab
            ? (tabs[card.tab] as ModelUsage)
            : card.usages[0]
          const row = stored.find((x) => x.usage === usage)
          if (!row) return null
          const p = drafts[usage] || {}
          const cfg: ModeleChange = {
            provider: p.provider ?? row.provider,
            model_id: p.model_id ?? row.model_id,
            api_url: p.api_url ?? row.api_url,
          }
          const changed = Boolean(changes[usage])
          const active = card.tab
            ? activeStatuses.find(
                (x) => x.kind === (card.tab === "llm" ? "chat" : "vision")
              )
            : undefined
          const activeUsage = card.tab
            ? active?.regressed
              ? card.usages[1]
              : card.usages[0]
            : undefined
          return (
            <div className="space-y-3 rounded-lg border p-4" key={card.title}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold">{card.title}</h3>
                {active && (
                  <Badge
                    variant={active.regressed ? "destructive" : "secondary"}
                  >
                    {active.regressed ? "Régression active" : "Principal actif"}
                  </Badge>
                )}
              </div>
              {card.tab && (
                <Tabs
                  value={usage}
                  onValueChange={(value) =>
                    setTabs((p) => ({ ...p, [card.tab!]: value }))
                  }
                >
                  <TabsList className="w-full">
                    <TabsTrigger value={card.usages[0]} className="flex-1">
                      Principal
                    </TabsTrigger>
                    <TabsTrigger value={card.usages[1]} className="flex-1">
                      Régression
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
              )}
              {card.tab && (
                <p className="text-xs text-muted-foreground">
                  {usage === activeUsage
                    ? "Configuration actuellement utilisée"
                    : "Configuration de secours / principale inactive"}
                </p>
              )}
              <div className="space-y-1">
                <Label>Fournisseur</Label>
                <Select
                  value={cfg.provider}
                  onValueChange={(v) => {
                    const provider = v as ModeleChange["provider"]
                    setDrafts((p) => ({
                      ...p,
                      [usage]: {
                        ...p[usage],
                        provider,
                        api_url:
                          provider === "ollama"
                            ? usage === "embedding"
                              ? "http://localhost:11434/api/embed"
                              : "http://localhost:11434/api/chat"
                            : usage === "embedding"
                              ? "https://openrouter.ai/api/v1/embeddings"
                              : "https://openrouter.ai/api/v1/chat/completions",
                      },
                    }))
                  }}
                >
                  <SelectTrigger className={FIELD_CLASS}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="openrouter">OpenRouter</SelectItem>
                    <SelectItem value="ollama">Ollama</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor={`model-id-${usage}`}>
                  Identifiant du modèle
                </Label>
                <Input
                  id={`model-id-${usage}`}
                  value={cfg.model_id}
                  onChange={(e) =>
                    updateField(usage, "model_id", e.target.value)
                  }
                  className={FIELD_CLASS}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor={`model-url-${usage}`}>URL API</Label>
                <Input
                  id={`model-url-${usage}`}
                  value={cfg.api_url}
                  onChange={(e) =>
                    updateField(usage, "api_url", e.target.value)
                  }
                  className={FIELD_CLASS}
                />
              </div>
              {usage === "embedding" && changed && (
                <p className="text-xs text-amber-600">
                  Attention : changer l'Embedding peut nécessiter une
                  réindexation ChromaDB.
                </p>
              )}
              {testMessage[usage] && (
                <p className="text-xs" role="status">
                  {testMessage[usage]}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={test.isPending || !validConfig(cfg)}
                  onClick={() => test.mutate({ usage, config: cfg })}
                >
                  Tester
                </Button>
                <Button
                  size="sm"
                  variant="default"
                  className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
                  disabled={!changed || !validConfig(cfg) || save.isPending}
                  onClick={() =>
                    usage === "embedding"
                      ? setConfirmEmbedding(true)
                      : save.mutate({ usage, confirmed: false })
                  }
                >
                  <FloppyDiskIcon className="size-4" /> Enregistrer
                </Button>
              </div>
            </div>
          )
        })}
        {feedback && (
          <p role="status" className="text-sm">
            {feedback}
          </p>
        )}
        <AlertDialog open={confirmEmbedding} onOpenChange={setConfirmEmbedding}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Confirmer le changement d'Embedding ?
              </AlertDialogTitle>
              <AlertDialogDescription>
                Les vecteurs existants ne seront pas réindexés automatiquement.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  save.mutate({ usage: "embedding", confirmed: true })
                }
              >
                Confirmer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

function QuotaSettingsCard() {
  const { canAccess } = useAccess()
  const role = useAuthStore((state) => state.user?.role)
  const client = useQueryClient()
  const canRead = canAccess("settings:quota", ["expert"])
  const { data: cycles = [], isError } = useQuery({
    queryKey: ["ai-cycles"],
    queryFn: aiQuotaApi.cycles,
    enabled: canRead,
  })
  const { data: users = [] } = useQuery({
    queryKey: ["ai-users"],
    queryFn: aiQuotaApi.users,
    enabled: canRead,
  })
  const [drafts, setDrafts] = React.useState<
    Record<
      string,
      { threshold_tokens: string; reset_period: AiCycle["reset_period"] }
    >
  >({})
  const [feedback, setFeedback] = React.useState<string | null>(null)
  const [pendingReset, setPendingReset] = React.useState<{
    scope: AiScope
    user_id?: number
  } | null>(null)
  const refresh = async () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ["ai-cycles"] }),
      client.invalidateQueries({ queryKey: ["ai-users"] }),
      client.invalidateQueries({ queryKey: ["active-model-status"] }),
      client.invalidateQueries({ queryKey: ["llm-quota-me"] }),
    ])
  const save = useMutation({
    mutationFn: aiQuotaApi.save,
    onSuccess: async () => {
      setFeedback("Seuil enregistré.")
      await refresh()
    },
    onError: () => setFeedback("Échec de l'enregistrement."),
  })
  const reset = useMutation({
    mutationFn: aiQuotaApi.reset,
    onSuccess: async () => {
      setPendingReset(null)
      setFeedback("Compteurs réinitialisés.")
      await refresh()
    },
    onError: () => setFeedback("Échec de la réinitialisation."),
  })
  if (!canRead) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>Seuil de régression IA (LLM + VLM)</CardTitle>
        <CardDescription>
          Un seul seuil par périmètre. Lorsque le total des tokens LLM et VLM
          atteint ce seuil, les deux modèles basculent ensemble sur leurs
          secours respectifs.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isError && (
          <p className="text-sm text-destructive">
            Impossible de charger les compteurs IA.
          </p>
        )}
        {cycles.map((cycle) => {
          const key = cycle.scope
          const draft = drafts[key]
          const threshold =
            draft?.threshold_tokens ?? String(cycle.threshold_tokens)
          const period = draft?.reset_period ?? cycle.reset_period
          const canModify = cycle.scope !== "expert_v2" || role === "expert_v2"
          const valid =
            Number.isSafeInteger(Number(threshold)) &&
            Number(threshold) > 0 &&
            Number(threshold) <= 2000000000
          return (
            <div key={key} className="space-y-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">
                  {cycle.scope === "expert_v2"
                    ? "Expert V2"
                    : "Global (Normal, Admin, Expert)"}
                </span>
                <Badge variant={cycle.regressed ? "destructive" : "secondary"}>
                  {cycle.regressed
                    ? "LLM + VLM : secours"
                    : "LLM + VLM : principaux"}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {cycle.tokens_used.toLocaleString("fr-FR")} /{" "}
                {cycle.threshold_tokens.toLocaleString("fr-FR")} tokens LLM +
                VLM · Depuis le{" "}
                {new Date(cycle.period_started_at).toLocaleDateString("fr-FR")}
              </p>
              <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div className="space-y-1">
                  <Label>Seuil commun (tokens)</Label>
                  <Input
                    type="number"
                    min={1}
                    max={2000000000}
                    value={threshold}
                    disabled={!canModify || save.isPending}
                    onChange={(e) =>
                      setDrafts((p) => ({
                        ...p,
                        [key]: {
                          threshold_tokens: e.target.value,
                          reset_period: period,
                        },
                      }))
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label>Renouvellement</Label>
                  <Select
                    value={period}
                    disabled={!canModify || save.isPending}
                    onValueChange={(v) =>
                      setDrafts((p) => ({
                        ...p,
                        [key]: {
                          threshold_tokens: threshold,
                          reset_period: v as AiCycle["reset_period"],
                        },
                      }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manuel</SelectItem>
                      <SelectItem value="daily">Quotidien</SelectItem>
                      <SelectItem value="weekly">Hebdomadaire</SelectItem>
                      <SelectItem value="monthly">Mensuel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  variant="default"
                  className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
                  disabled={
                    !canModify ||
                    !valid ||
                    save.isPending ||
                    (threshold === String(cycle.threshold_tokens) &&
                      period === cycle.reset_period)
                  }
                  onClick={() =>
                    save.mutate({
                      scope: cycle.scope,
                      threshold_tokens: Number(threshold),
                      reset_period: period,
                    })
                  }
                >
                  Enregistrer
                </Button>
              </div>
              <div className="flex justify-end">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!canModify || reset.isPending}
                  onClick={() => setPendingReset({ scope: cycle.scope })}
                >
                  Réinitialiser le cycle LLM + VLM
                </Button>
              </div>
            </div>
          )
        })}
        <div className="space-y-2">
          <Label>Consommations individuelles (LLM + VLM)</Label>
          <div className="max-h-72 divide-y overflow-y-auto rounded-md border">
            {users.map((user) => (
              <div
                key={user.user_id}
                className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {user.username || user.numero} ({user.numero}){" "}
                    {user.role === "expert_v2" && (
                      <Badge variant="outline">Expert V2</Badge>
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total :{" "}
                    {(user.total ?? user.chat + user.vision).toLocaleString(
                      "fr-FR"
                    )}{" "}
                    tokens · LLM : {user.chat.toLocaleString("fr-FR")} · VLM :{" "}
                    {user.vision.toLocaleString("fr-FR")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={user.role === "expert_v2" && role !== "expert_v2"}
                  onClick={() =>
                    setPendingReset({
                      scope: user.role === "expert_v2" ? "expert_v2" : "global",
                      user_id: user.user_id,
                    })
                  }
                >
                  Réinitialiser
                </Button>
              </div>
            ))}
            {!users.length && (
              <p className="p-3 text-sm text-muted-foreground">
                Aucun utilisateur.
              </p>
            )}
          </div>
        </div>
        {feedback && (
          <p role="status" className="text-sm">
            {feedback}
          </p>
        )}
        <AlertDialog
          open={pendingReset !== null}
          onOpenChange={(open) => {
            if (!open) setPendingReset(null)
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Réinitialiser les compteurs LLM + VLM ?
              </AlertDialogTitle>
              <AlertDialogDescription>
                La réinitialisation de tous les comptes du périmètre ou d'Expert
                V2 remet également les deux modèles principaux en service. Les
                historiques restent conservés.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                disabled={reset.isPending}
                className="cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed"
                onClick={(e) => {
                  e.preventDefault()
                  if (pendingReset) reset.mutate(pendingReset)
                }}
              >
                Confirmer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  )
}

function EnvSection() {
  return (
    <div className="space-y-4">
      <LlmProviderCard />
    </div>
  )
}

// ─── Accès ───────────────────────────────────────────────────────────────────
// Matrice « fonctionnalité × type d'utilisateur », chargée (GET /access) et
// enregistrée (PUT /access, uniquement les lignes modifiées) côté backend.
// Les clés absentes en base sont refusées (migration requise).

const ACCESS_ROLES: { id: Role; label: string; description: string }[] = [
  {
    id: "normal",
    label: "Normal",
    description: "Consultation des textes et chatbot.",
  },
  {
    id: "admin",
    label: "Admin",
    description: "Gestion des textes, des référentiels et des utilisateurs.",
  },
  {
    id: "expert",
    label: "Expert",
    description: "Permissions configurables par Expert V2.",
  },
]

interface AccessItem {
  id: string
  label: string
  description?: string
  roles: Role[]
  /** Ligne verrouillée : non modifiable (ex. la section Accès elle-même). */
  fixed?: boolean
}

interface AccessGroup {
  id: string
  title: string
  description: string
  items: AccessItem[]
}

const ACCESS_GROUPS: AccessGroup[] = [
  {
    id: "pages",
    title: "Pages du backoffice",
    description: "Liens de la barre latérale et pages associées.",
    items: [
      {
        id: "page:apercu",
        label: "Recherche",
        roles: ["normal", "admin", "expert"],
      },
      {
        id: "page:chatbot",
        label: "Chatbot",
        roles: ["normal", "admin", "expert"],
      },
      {
        id: "page:textes",
        label: "Tous les textes",
        roles: ["normal", "admin", "expert"],
      },
      {
        id: "page:add-texte",
        label: "Ajouter un texte",
        roles: ["admin", "expert"],
      },
      {
        id: "page:categories",
        label: "Catégories de texte",
        roles: ["admin", "expert"],
      },
      {
        id: "page:statuts",
        label: "Statuts de texte",
        roles: ["admin", "expert"],
      },
      {
        id: "page:themes",
        label: "Thèmes de texte",
        roles: ["admin", "expert"],
      },
      { id: "page:users", label: "Utilisateurs", roles: ["admin", "expert"] },
      { id: "page:code-douanes", label: "Code des douanes", roles: ["expert"] },
      {
        id: "page:historiques",
        label: "Historiques",
        roles: ["admin", "expert"],
      },
      { id: "page:consommations", label: "Consommations", roles: ["expert"] },
      {
        id: "page:bdd-vectorielle",
        label: "BDD vectorielle",
        roles: ["expert"],
      },
    ],
  },
  {
    id: "actions",
    title: "Actions sur les utilisateurs",
    description:
      "Permissions API indépendantes de l'accès à la page Utilisateurs.",
    items: [
      { id: "action:users-create", label: "Créer des utilisateurs", roles: [] },
      {
        id: "action:users-update",
        label: "Modifier des utilisateurs",
        roles: [],
      },
      {
        id: "action:users-delete",
        label: "Supprimer des utilisateurs",
        roles: [],
      },
    ],
  },
  {
    id: "parametres",
    title: "Sections des paramètres",
    description: "Sections visibles dans cette fenêtre de paramètres.",
    // Dérivé de SETTINGS_SECTIONS pour rester cohérent avec le dialog.
    items: SETTINGS_SECTIONS.map((s) => ({
      id: `settings:${s.id}`,
      label: s.title ?? s.label,
      description: s.description,
      roles: s.roles,
      fixed: s.id === "acces",
    })),
  },
]

const ALL_ACCESS_ITEMS = ACCESS_GROUPS.flatMap((g) => g.items)

function sameRoles(a: Role[] = [], b: Role[] = []): boolean {
  return a.length === b.length && a.every((r) => b.includes(r))
}

function AccessSwitch({
  checked,
  disabled,
  label,
  title,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  title?: string
  onChange: () => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-solid transition-colors",
        "focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:outline-none",
        "disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "border-primary bg-primary" : "border-foreground/30 bg-muted"
      )}
    >
      <span
        className={cn(
          "pointer-events-none block size-3.5 rounded-full bg-background shadow transition-transform",
          checked ? "translate-x-[18px]" : "translate-x-[2px]"
        )}
      />
    </button>
  )
}

export function AccesSection() {
  const queryClient = useQueryClient()
  const { data, isLoading, isError } = useQuery({
    queryKey: ACCESS_QUERY_KEY,
    queryFn: fetchAccess,
  })
  const [drafts, setDrafts] = React.useState<Record<string, Role[]>>({})
  const [justSaved, setJustSaved] = React.useState(false)

  // Matrice enregistrée = défauts du front complétés par la base.
  const saved = React.useMemo<Record<string, Role[]>>(
    () =>
      Object.fromEntries(
        ALL_ACCESS_ITEMS.map((item) => [item.id, data?.matrix?.[item.id] ?? []])
      ),
    [data]
  )
  const matrix = { ...saved, ...drafts }

  const dirtyIds = new Set(
    ALL_ACCESS_ITEMS.filter(
      (item) => !sameRoles(matrix[item.id], saved[item.id])
    ).map((item) => item.id)
  )

  const saveMutation = useMutation({
    mutationFn: () =>
      updateAccessRequest({
        changes: [...dirtyIds].map((cle) => ({ cle, roles: matrix[cle] })),
      }),
    onSuccess: (res) => {
      queryClient.setQueryData(ACCESS_QUERY_KEY, res)
      setDrafts({})
      setJustSaved(true)
    },
  })

  const toggle = (itemId: string, role: Role) => {
    setJustSaved(false)
    setDrafts((prev) => {
      const current = prev[itemId] ?? saved[itemId] ?? []
      const next = current.includes(role)
        ? current.filter((r) => r !== role)
        : [...current, role]
      return { ...prev, [itemId]: next }
    })
  }

  const resetAll = () => {
    setJustSaved(false)
    setDrafts({})
  }

  const handleSave = () => {
    if (dirtyIds.size === 0 || saveMutation.isPending) return
    setJustSaved(false)
    saveMutation.mutate()
  }

  if (isLoading) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    )
  }

  return (
    <>
      <Alert>
        <InfoIcon />
        <AlertTitle>Règles d'accès</AlertTitle>
        <AlertDescription>
          Les changements s'appliquent aux routes protégées et à la navigation.
          Expert V2 détient tous les droits et est le seul à pouvoir modifier
          cette matrice. Les rôles Normal, Admin et Expert ont des accès
          configurables.
        </AlertDescription>
      </Alert>
      {isError && (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertDescription>
            Impossible de charger les accès. Aucun droit implicite n’est
            accordé.
          </AlertDescription>
        </Alert>
      )}
      {saveMutation.isError && (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertDescription>
            {errorMessage(saveMutation.error, "Échec de l'enregistrement.")}
          </AlertDescription>
        </Alert>
      )}

      {/* ── Résumé par type d'utilisateur ── */}
      <div className="grid gap-3 sm:grid-cols-3">
        {ACCESS_ROLES.map((role) => {
          const count = ALL_ACCESS_ITEMS.filter((item) =>
            matrix[item.id]?.includes(role.id)
          ).length
          const total = ALL_ACCESS_ITEMS.length
          return (
            <Card key={role.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {role.label}
                  {false && role.id === "expert" && (
                    <LockSimpleIcon
                      className="size-3.5 text-muted-foreground"
                      aria-label="Accès verrouillé"
                    />
                  )}
                </CardTitle>
                <CardDescription>{role.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  role="presentation"
                >
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${(count / total) * 100}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {count} accès sur {total}
                </p>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* ── Matrices d'accès ── */}
      {ACCESS_GROUPS.map((group) => (
        <Card key={group.id}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
            <CardDescription>{group.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 hover:bg-muted/50">
                    <TableHead>Fonctionnalité</TableHead>
                    {ACCESS_ROLES.map((role) => (
                      <TableHead key={role.id} className="w-20 text-center">
                        {role.label}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {group.items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium">{item.label}</span>
                          {dirtyIds.has(item.id) && (
                            <Badge
                              variant="outline"
                              className="h-5 px-1.5 text-[10px]"
                            >
                              Modifié
                            </Badge>
                          )}
                          {item.fixed && (
                            <LockSimpleIcon
                              className="size-3.5 text-muted-foreground"
                              aria-label="Ligne verrouillée"
                            />
                          )}
                        </div>
                        {item.description && (
                          <p className="hidden text-xs text-muted-foreground sm:block">
                            {item.description}
                          </p>
                        )}
                      </TableCell>
                      {ACCESS_ROLES.map((role) => {
                        const locked = !!item.fixed
                        return (
                          <TableCell key={role.id} className="text-center">
                            <div className="flex justify-center">
                              <AccessSwitch
                                checked={!!matrix[item.id]?.includes(role.id)}
                                disabled={locked}
                                label={`${role.label} : accès à ${item.label}`}
                                title={
                                  item.fixed
                                    ? "Cette ligne ne peut pas être modifiée"
                                    : undefined
                                }
                                onChange={() => toggle(item.id, role.id)}
                              />
                            </div>
                          </TableCell>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* ── Actions (sous les tableaux) : messages à gauche, boutons à droite ── */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {justSaved && dirtyIds.size === 0 && (
            <span className="flex items-center gap-1 text-primary">
              <CheckCircleIcon className="size-4" weight="fill" />
              Accès enregistrés
            </span>
          )}
          {dirtyIds.size > 0 && (
            <span className="font-medium text-foreground">
              {dirtyIds.size} modification{dirtyIds.size > 1 ? "s" : ""} non
              enregistrée{dirtyIds.size > 1 ? "s" : ""}
            </span>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {dirtyIds.size > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className={OUTLINE_BUTTON_CLASS}
              onClick={resetAll}
              disabled={saveMutation.isPending}
            >
              <ArrowCounterClockwiseIcon className="size-4" />
              Tout annuler
            </Button>
          )}
          <Button
            type="button"
            variant="default"
            size="sm"
            className="cursor-pointer border border-solid border-primary bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 disabled:opacity-60"
            onClick={handleSave}
            disabled={dirtyIds.size === 0 || saveMutation.isPending}
          >
            <FloppyDiskIcon className="size-4" />
            {saveMutation.isPending ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </div>
      </div>
    </>
  )
}

// ─── Documents ───────────────────────────────────────────────────────────────
// Liste tous les documents (table `documents`), avec recherche par nom, tri
// (date / taille) et filtre par statut (orphelin ou lié à un texte). Un
// document est "orphelin" quand aucune ligne `textes_documents` ne pointe
// vers lui (donné par GET /documents/orphelins) — dans ce cas, il peut être
// supprimé directement depuis cette liste.

type DocumentSortOption = "recent" | "ancien" | "taille_desc" | "taille_asc"
type DocumentStatusFilter = "tous" | "orphelins" | "lies"

function formatTaille(octets: number | null): string {
  if (octets == null) return "—"
  if (octets < 1024) return `${octets} o`
  if (octets < 1024 * 1024) return `${(octets / 1024).toFixed(1)} Ko`
  return `${(octets / (1024 * 1024)).toFixed(1)} Mo`
}

function formatDate(value: string | null): string {
  if (!value) return "—"
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })
}

function DocumentsSection() {
  const queryClient = useQueryClient()

  const [search, setSearch] = React.useState("")
  const [sortBy, setSortBy] = React.useState<DocumentSortOption>("recent")
  const [statusFilter, setStatusFilter] =
    React.useState<DocumentStatusFilter>("tous")

  // Document en attente de confirmation de suppression (null = aucun
  // AlertDialog ouvert). On garde le document entier pour afficher son nom
  // dans le message de confirmation.
  const [documentASupprimer, setDocumentASupprimer] =
    React.useState<DocumentType | null>(null)

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: fetchDocuments,
  })

  const { data: orphanDocuments = [] } = useQuery({
    queryKey: ["documents-orphelins"],
    queryFn: fetchOrphanDocuments,
  })

  const orphanIds = React.useMemo(
    () => new Set(orphanDocuments.map((doc) => doc.id)),
    [orphanDocuments]
  )

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteOrphanDocument(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] })
      queryClient.invalidateQueries({ queryKey: ["documents-orphelins"] })
      setDocumentASupprimer(null)
    },
  })

  const documentsAffiches = React.useMemo(() => {
    let result = documents.filter((doc) =>
      (doc.nom ?? "").toLowerCase().includes(search.toLowerCase())
    )

    if (statusFilter === "orphelins") {
      result = result.filter((doc) => orphanIds.has(doc.id))
    } else if (statusFilter === "lies") {
      result = result.filter((doc) => !orphanIds.has(doc.id))
    }

    const parseDate = (value: string | null) =>
      value ? new Date(value).getTime() : 0

    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case "recent":
          return parseDate(b.date_upload) - parseDate(a.date_upload)
        case "ancien":
          return parseDate(a.date_upload) - parseDate(b.date_upload)
        case "taille_desc":
          return (b.taille_octets ?? 0) - (a.taille_octets ?? 0)
        case "taille_asc":
          return (a.taille_octets ?? 0) - (b.taille_octets ?? 0)
        default:
          return 0
      }
    })

    return result
  }, [documents, search, sortBy, statusFilter, orphanIds])

  return (
    <>
      {/* ── Barre de recherche + filtres ── */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par nom…"
            aria-label="Rechercher un document par nom"
            className={cn(FIELD_CLASS, "pl-8")}
          />
        </div>

        <Select
          value={sortBy}
          onValueChange={(v) => setSortBy(v as DocumentSortOption)}
        >
          <SelectTrigger
            className={cn(FIELD_CLASS, "w-full cursor-pointer sm:w-44")}
            aria-label="Trier les documents"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Plus récent</SelectItem>
            <SelectItem value="ancien">Plus ancien</SelectItem>
            <SelectItem value="taille_desc">Taille (plus grand)</SelectItem>
            <SelectItem value="taille_asc">Taille (plus petit)</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as DocumentStatusFilter)}
        >
          <SelectTrigger
            className={cn(FIELD_CLASS, "w-full cursor-pointer sm:w-44")}
            aria-label="Filtrer par statut"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="tous">Tous</SelectItem>
            <SelectItem value="orphelins">Orphelins</SelectItem>
            <SelectItem value="lies">Liés à un texte</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ── Erreurs des actions ── */}
      {deleteMutation.isError && (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertDescription>
            {errorMessage(deleteMutation.error, "Échec de la suppression.")}
          </AlertDescription>
        </Alert>
      )}

      {/* ── Liste ── */}
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : documentsAffiches.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          Aucun document ne correspond.
        </p>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead>Nom</TableHead>
                <TableHead className="hidden sm:table-cell">Taille</TableHead>
                <TableHead className="hidden sm:table-cell">Date</TableHead>
                <TableHead>Statut</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {documentsAffiches.map((doc: DocumentType) => {
                const estOrphelin = orphanIds.has(doc.id)
                return (
                  <TableRow key={doc.id}>
                    <TableCell className="max-w-40 sm:max-w-64">
                      <div className="truncate font-medium">
                        {doc.nom ?? "—"}
                      </div>
                      <div className="truncate text-xs text-muted-foreground sm:hidden">
                        {formatTaille(doc.taille_octets)} ·{" "}
                        {formatDate(doc.date_upload)}
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatTaille(doc.taille_octets)}
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatDate(doc.date_upload)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={estOrphelin ? "outline" : "secondary"}>
                        {estOrphelin ? "Orphelin" : "Lié"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {estOrphelin && (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setDocumentASupprimer(doc)}
                          disabled={deleteMutation.isPending}
                          title="Supprimer ce document orphelin"
                          aria-label="Supprimer ce document orphelin"
                          className={cn(
                            "size-7",
                            OUTLINE_BUTTON_CLASS,
                            "hover:border-destructive/50 hover:text-destructive"
                          )}
                        >
                          <TrashIcon className="size-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* ── Confirmation de suppression ── */}
      <AlertDialog
        open={documentASupprimer !== null}
        onOpenChange={(open) => {
          if (!open) setDocumentASupprimer(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce document ?</AlertDialogTitle>
            <AlertDialogDescription>
              {documentASupprimer && (
                <>
                  Le fichier «&nbsp;{documentASupprimer.nom}&nbsp;» sera
                  définitivement supprimé du serveur. Cette action est
                  irréversible.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={ALERT_FOOTER_CLASS}>
            <AlertDialogCancel
              disabled={deleteMutation.isPending}
              className={ALERT_CANCEL_CLASS}
            >
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteMutation.isPending}
              className={cn(
                buttonVariants({ variant: "destructive" }),
                ALERT_ACTION_CLASS
              )}
              onClick={(e) => {
                // Empêche la fermeture automatique : le dialogue se ferme
                // dans onSuccess de la mutation, une fois le document supprimé.
                e.preventDefault()
                if (documentASupprimer) {
                  deleteMutation.mutate(documentASupprimer.id)
                }
              }}
            >
              {deleteMutation.isPending ? "Suppression…" : "Supprimer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
