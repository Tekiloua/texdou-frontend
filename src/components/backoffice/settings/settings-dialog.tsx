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
  GearIcon,
  UserCircleIcon,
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
  EyeIcon,
  EyeSlashIcon,
  InfoIcon,
  SunIcon,
  MoonIcon,
  MonitorIcon,
  CheckIcon,
} from "@phosphor-icons/react"
import { cn } from "@/lib/utils"
import { useTheme } from "@/components/theme-provider"
import { COLOR_THEMES, type ThemePreview } from "@/lib/color-themes"
import { useColorThemeStore } from "@/store/color-theme-store"
import {
  fetchDocuments,
  fetchOrphanDocuments,
  deleteOrphanDocument,
  fetchAllRagStatus,
  includeDocumentInRag,
  type DocumentType,
} from "@/api/api"

// ─── Sections affichées dans la sidebar du dialog ───────────────────────────
// Volontairement réduit par rapport aux paramètres de Claude.ai : seules les
// sections pertinentes pour ce projet sont gardées.
// L'ordre du tableau = l'ordre dans la sidebar.
type SettingsSectionId =
  | "general"
  | "compte"
  | "apparence"
  | "documents"
  | "prompt"
  | "env"

const SETTINGS_SECTIONS: {
  id: SettingsSectionId
  label: string
  /** Titre affiché dans l'en-tête si différent du libellé de la sidebar. */
  title?: string
  description: string
  icon: React.ReactNode
}[] = [
  {
    id: "general",
    label: "Général",
    description: "Paramètres généraux de l'application.",
    icon: <GearIcon className="size-4" />,
  },
  {
    id: "compte",
    label: "Compte",
    description: "Informations liées à votre compte utilisateur.",
    icon: <UserCircleIcon className="size-4" />,
  },
  {
    id: "apparence",
    label: "Apparence",
    description: "Choisissez le mode et les couleurs de l'application.",
    icon: <PaletteIcon className="size-4" />,
  },
  {
    id: "documents",
    label: "Documents",
    description:
      "Gérez les documents téléversés et leur inclusion dans le RAG.",
    icon: <FilesIcon className="size-4" />,
  },
  {
    id: "prompt",
    label: "Prompt RAG",
    title: "Prompt système du RAG",
    description:
      "Définit la façon dont l'assistant répond à partir de vos documents.",
    icon: <ChatTextIcon className="size-4" />,
  },
  {
    id: "env",
    label: "Environnement",
    title: "Variables d'environnement",
    description: "Configuration du backend (équivalent du fichier .env).",
    icon: <BracketsCurlyIcon className="size-4" />,
  },
]

interface SettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const [activeSection, setActiveSection] =
    React.useState<SettingsSectionId>("general")

  const current =
    SETTINGS_SECTIONS.find((s) => s.id === activeSection) ??
    SETTINGS_SECTIONS[0]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Mobile : colonne (navigation horizontale en haut, contenu dessous).
          ≥ md : sidebar à gauche, contenu à droite. */}
      <DialogContent
        showCloseButton={false}
        className="flex h-[90dvh] max-h-[720px] w-[calc(100%-1rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl md:h-[640px] md:flex-row"
      >
        <DialogTitle className="sr-only">Paramètres</DialogTitle>
        <DialogDescription className="sr-only">
          Gérez les paramètres de l'application.
        </DialogDescription>

        {/* ── Navigation ── */}
        <nav
          aria-label="Sections des paramètres"
          className="flex shrink-0 gap-1 overflow-x-auto border-b border-sidebar-border bg-sidebar p-2 text-sidebar-foreground md:w-60 md:flex-col md:overflow-y-auto md:overflow-x-visible md:border-b-0 md:border-r md:p-3"
        >
          <p className="hidden px-2 pb-2 pt-1 text-sm font-medium text-sidebar-foreground md:block">
            Paramètres
          </p>
          {SETTINGS_SECTIONS.map((section) => (
            <Button
              key={section.id}
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setActiveSection(section.id)}
              aria-current={activeSection === section.id ? "page" : undefined}
              className={cn(
                "shrink-0 cursor-pointer justify-start gap-2 whitespace-nowrap border",
                activeSection === section.id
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
                {current.title ?? current.label}
              </h2>
              <p className="text-sm text-muted-foreground">
                {current.description}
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
            <SectionPanel active={activeSection === "general"}>
              <GeneralSection />
            </SectionPanel>
            <SectionPanel active={activeSection === "compte"}>
              <CompteSection />
            </SectionPanel>
            <SectionPanel active={activeSection === "apparence"}>
              <ApparenceSection />
            </SectionPanel>
            <SectionPanel active={activeSection === "documents"}>
              <DocumentsSection />
            </SectionPanel>
            <SectionPanel active={activeSection === "prompt"}>
              <PromptSection />
            </SectionPanel>
            <SectionPanel active={activeSection === "env"}>
              <EnvSection />
            </SectionPanel>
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

// ─── Sections simples ────────────────────────────────────────────────────────
// Contenu volontairement minimal / à brancher sur les vraies données du
// projet (utilisateur connecté, préférences, etc.).

function GeneralSection() {
  return (
    <p className="text-sm text-muted-foreground">
      Aucun paramètre général à configurer pour le moment.
    </p>
  )
}

function CompteSection() {
  return (
    <p className="text-sm text-muted-foreground">
      Aucune information de compte à afficher pour le moment.
    </p>
  )
}

type ThemeMode = "light" | "dark" | "system"

const THEME_MODES: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Clair", icon: <SunIcon className="size-4" /> },
  { value: "dark", label: "Sombre", icon: <MoonIcon className="size-4" /> },
  { value: "system", label: "Système", icon: <MonitorIcon className="size-4" /> },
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
                  <ThemeSwatch preview={isDark ? t.preview.dark : t.preview.light} />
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
    </>
  )
}

// ─── Prompt RAG ──────────────────────────────────────────────────────────────
// Éditeur du prompt système du RAG — VERSION INTERFACE SEULE.
// Aucune communication avec le backend pour l'instant : les versions sont
// gardées en mémoire (état React) et repartent des valeurs d'exemple
// ci-dessous à chaque ouverture. Les endroits à brancher sur l'API plus tard
// sont marqués « TODO API ».
//
// Deux prompts sont éditables :
//   - "rag"        : utilisé quand des chunks pertinents ont été trouvés
//                    (doit contenir le marqueur {context})
//   - "no_context" : utilisé quand aucun chunk pertinent n'a été trouvé
//
// Les brouillons non enregistrés sont conservés par prompt : on peut passer
// d'un onglet à l'autre sans rien perdre.

type PromptName = "rag" | "no_context"

interface PromptVersion {
  version: number
  is_active: boolean
  created_at: string
  created_by: string | null
  content: string
}

// Données d'exemple (à remplacer par GET /prompts/{name}/history).
const INITIAL_VERSIONS: Record<PromptName, PromptVersion[]> = {
  rag: [
    {
      version: 2,
      is_active: true,
      created_at: "2026-12-04T09:30:00Z",
      created_by: "admin",
      content:
        "Tu es un assistant virtuel qui répond UNIQUEMENT à partir du contexte fourni ci-dessous, extrait de la base de connaissance documentaire.\n\n" +
        "Règles strictes :\n" +
        "- N'utilise JAMAIS tes connaissances générales.\n" +
        "- Si l'information n'est pas dans le contexte, dis-le explicitement. N'invente rien.\n" +
        "- Cite la source (nom du document) quand c'est pertinent.\n" +
        "- Réponds en Markdown, de façon claire et structurée.\n\n" +
        "Contexte :\n{context}",
    },
    {
      version: 1,
      is_active: false,
      created_at: "2026-12-01T14:10:00Z",
      created_by: "admin",
      content:
        "Tu es un assistant virtuel. Réponds à partir du contexte suivant.\n\nContexte :\n{context}",
    },
  ],
  no_context: [
    {
      version: 1,
      is_active: true,
      created_at: "2026-12-01T14:10:00Z",
      created_by: "admin",
      content:
        "Tu es un assistant virtuel branché sur une base de connaissance documentaire. Aucun document pertinent n'a été trouvé pour cette question. Réponds que tu ne disposes d'aucune information sur ce sujet dans les documents disponibles.",
    },
  ],
}

const PROMPT_TABS: {
  name: PromptName
  label: string
  description: string
  requiredPlaceholder?: string
}[] = [
  {
    name: "rag",
    label: "Avec contexte",
    description:
      "Utilisé quand des documents pertinents sont trouvés. Le marqueur {context} est remplacé par les extraits récupérés.",
    requiredPlaceholder: "{context}",
  },
  {
    name: "no_context",
    label: "Sans contexte",
    description:
      "Utilisé quand aucun document pertinent n'est trouvé pour la question.",
  },
]


function formatDateTime(value: string | null): string {
  if (!value) return "—"
  return new Date(value).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  })
}

function PromptSection() {
  const [promptName, setPromptName] = React.useState<PromptName>("rag")
  const [versions, setVersions] =
    React.useState<Record<PromptName, PromptVersion[]>>(INITIAL_VERSIONS)
  const [drafts, setDrafts] = React.useState<Partial<Record<PromptName, string>>>({})
  const [historyOpen, setHistoryOpen] = React.useState(false)
  const [versionARestaurer, setVersionARestaurer] =
    React.useState<PromptVersion | null>(null)
  // Numéro de la dernière version enregistrée (pour le message de succès).
  const [savedVersion, setSavedVersion] = React.useState<number | null>(null)

  const tab = PROMPT_TABS.find((t) => t.name === promptName) ?? PROMPT_TABS[0]

  const history = versions[promptName]
  const activeEntry = history.find((v) => v.is_active)
  const activeContent = activeEntry?.content ?? ""
  const activeVersion = activeEntry?.version

  const draft = drafts[promptName]
  const value = draft ?? activeContent
  const isDirty = draft !== undefined && draft !== activeContent
  const missingPlaceholder =
    tab.requiredPlaceholder !== undefined &&
    !value.includes(tab.requiredPlaceholder)
  const canSave = isDirty && !missingPlaceholder && value.trim() !== ""

  const clearDraft = (name: PromptName) =>
    setDrafts((prev) => {
      const next = { ...prev }
      delete next[name]
      return next
    })

  const setDraft = (text: string) => {
    setSavedVersion(null)
    setDrafts((prev) => ({ ...prev, [promptName]: text }))
  }

  const switchPrompt = (name: PromptName) => {
    if (name === promptName) return
    setSavedVersion(null)
    setPromptName(name)
  }

  // TODO API : remplacer par PUT /prompts/{name} (puis recharger l'historique).
  const handleSave = () => {
    if (!canSave) return
    const newVersion = Math.max(0, ...history.map((v) => v.version)) + 1
    const entry: PromptVersion = {
      version: newVersion,
      is_active: true,
      created_at: new Date().toISOString(),
      created_by: "Vous",
      content: value,
    }
    setVersions((prev) => ({
      ...prev,
      [promptName]: [
        entry,
        ...prev[promptName].map((v) => ({ ...v, is_active: false })),
      ],
    }))
    clearDraft(promptName)
    setSavedVersion(newVersion)
  }

  // TODO API : remplacer par POST /prompts/{name}/rollback/{version}.
  const confirmRestore = () => {
    if (!versionARestaurer) return
    const target = versionARestaurer.version
    setVersions((prev) => ({
      ...prev,
      [promptName]: prev[promptName].map((v) => ({
        ...v,
        is_active: v.version === target,
      })),
    }))
    clearDraft(promptName)
    setSavedVersion(null)
    setVersionARestaurer(null)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault()
      handleSave()
    }
  }

  return (
    <>
      {/* ── Éditeur ── */}
      <Card>
        <CardHeader>
          <CardTitle>Prompt système</CardTitle>
          <CardDescription>
            Chaque enregistrement crée une nouvelle version, que vous pouvez
            restaurer depuis l'historique.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Tabs
            value={promptName}
            onValueChange={(v) => switchPrompt(v as PromptName)}
          >
            <TabsList className="h-10 border border-foreground/20 bg-muted p-1">
              {PROMPT_TABS.map((t) => (
                <TabsTrigger
                  key={t.name}
                  value={t.name}
                  className="cursor-pointer gap-1.5 px-4 text-foreground/70 hover:text-foreground data-[state=active]:border-transparent data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm dark:data-[state=active]:border-transparent dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground"
                >
                  {t.label}
                  {t.name !== promptName && drafts[t.name] !== undefined && (
                    <span
                      className="size-1.5 rounded-full bg-primary"
                      title="Brouillon non enregistré"
                    />
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          <p className="text-sm text-muted-foreground">{tab.description}</p>

          <Textarea
            value={value}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            aria-label={`Prompt ${tab.label}`}
            aria-invalid={missingPlaceholder ? true : undefined}
            className={cn(FIELD_CLASS, "max-h-[60dvh] min-h-72 resize-y font-mono text-sm leading-relaxed")}
          />

          {missingPlaceholder && (
            <Alert variant="destructive">
              <WarningCircleIcon />
              <AlertDescription>
                Le prompt doit contenir {tab.requiredPlaceholder}, sinon aucun
                extrait de document ne sera transmis au modèle.
              </AlertDescription>
            </Alert>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" onClick={handleSave} disabled={!canSave}>
              <FloppyDiskIcon className="size-4" />
              Enregistrer
            </Button>

            {isDirty && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className={OUTLINE_BUTTON_CLASS}
                onClick={() => {
                  setSavedVersion(null)
                  clearDraft(promptName)
                }}
              >
                <ArrowCounterClockwiseIcon className="size-4" />
                Annuler les modifications
              </Button>
            )}

            <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:ml-auto sm:w-auto">
              {savedVersion !== null && !isDirty && (
                <span className="flex items-center gap-1 text-primary">
                  <CheckCircleIcon className="size-4" weight="fill" />
                  Version {savedVersion} enregistrée
                </span>
              )}
              {isDirty && (
                <span className="font-medium text-foreground">
                  Modifications non enregistrées
                </span>
              )}
              <span>{value.length} caractères</span>
              {activeVersion !== undefined && (
                <span>Version active : v{activeVersion}</span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Historique ── */}
      <Card>
        <Collapsible
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          className="flex flex-col gap-6"
        >
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClockCounterClockwiseIcon className="size-4" />
              Historique des versions
            </CardTitle>
            <CardDescription>
              {history.length} version{history.length > 1 ? "s" : ""} pour ce
              prompt.
            </CardDescription>
            <CardAction>
              <CollapsibleTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={OUTLINE_BUTTON_CLASS}
                >
                  <CaretDownIcon
                    className={cn(
                      "size-4 transition-transform",
                      historyOpen && "rotate-180"
                    )}
                  />
                  {historyOpen ? "Masquer" : "Afficher"}
                </Button>
              </CollapsibleTrigger>
            </CardAction>
          </CardHeader>

          <CollapsibleContent>
            <CardContent>
              <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border">
                {history.map((v) => (
                  <li
                    key={v.version}
                    className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm"
                  >
                    <span className="w-10 font-mono font-medium text-foreground">
                      v{v.version}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-muted-foreground">
                      {formatDateTime(v.created_at)}
                      {v.created_by ? ` · ${v.created_by}` : ""}
                    </span>
                    {v.is_active ? (
                      <Badge>Active</Badge>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={cn("h-7 px-2", OUTLINE_BUTTON_CLASS)}
                          onClick={() => setDraft(v.content)}
                          title="Charger cette version dans l'éditeur sans l'activer"
                        >
                          Voir
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={cn("h-7 px-2", OUTLINE_BUTTON_CLASS)}
                          onClick={() => setVersionARestaurer(v)}
                        >
                          Restaurer
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>

      {/* ── Confirmation de restauration ── */}
      <AlertDialog
        open={versionARestaurer !== null}
        onOpenChange={(o) => {
          if (!o) setVersionARestaurer(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Restaurer cette version ?</AlertDialogTitle>
            <AlertDialogDescription>
              {versionARestaurer && (
                <>
                  La version v{versionARestaurer.version} deviendra la version
                  active et sera utilisée pour les prochaines questions.
                  {isDirty && " Vos modifications non enregistrées seront perdues."}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={ALERT_FOOTER_CLASS}>
            <AlertDialogCancel className={ALERT_CANCEL_CLASS}>
              Annuler
            </AlertDialogCancel>
            <AlertDialogAction
              className={ALERT_ACTION_CLASS}
              onClick={confirmRestore}
            >
              Restaurer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

// ─── Variables d'environnement ───────────────────────────────────────────────
// Éditeur visuel des variables du fichier .env du backend — INTERFACE SEULE.
// Les valeurs ci-dessous sont des exemples (aucun vrai secret) et rien n'est
// envoyé au serveur. Les prompts système (OPENROUTER_SYSTEM_PROMPT_*) ne sont
// volontairement pas listés ici : ils se modifient dans la section « Prompt
// RAG ». Les endroits à brancher sur l'API plus tard sont marqués « TODO API ».

interface EnvVarDef {
  key: string
  description: string
  /** Valeur d'exemple (à remplacer par la valeur renvoyée par le backend). */
  value: string
  /** Valeur sensible : masquée par défaut, bouton « afficher ». */
  secret?: boolean
  optional?: boolean
  placeholder?: string
  kind?: "text" | "integer" | "url"
  /** Si défini, la variable est choisie dans une liste. */
  options?: string[]
}

interface EnvGroup {
  id: string
  title: string
  description: string
  vars: EnvVarDef[]
}

const ENV_GROUPS: EnvGroup[] = [
  {
    id: "securite",
    title: "Base de données et sécurité",
    description: "Connexion PostgreSQL et authentification par cookie JWT.",
    vars: [
      {
        key: "DATABASE_URL",
        description: "URL de connexion PostgreSQL.",
        value: "postgresql://user:password@localhost:5432/texdou_db_v2",
        secret: true,
        placeholder: "postgresql://user:password@host:5432/base",
      },
      {
        key: "SECRET_KEY",
        description: "Clé de signature des jetons d'accès.",
        value: "your_secret_key_here",
        secret: true,
      },
      {
        key: "ALGORITHM",
        description: "Algorithme de signature des jetons.",
        value: "HS256",
        options: ["HS256", "HS384", "HS512"],
      },
      {
        key: "COOKIE_NAME",
        description: "Nom du cookie qui contient le jeton.",
        value: "access_token",
      },
      {
        key: "ACCESS_TOKEN_EXPIRE_HOURS",
        description: "Durée de validité d'une session, en heures.",
        value: "12",
        kind: "integer",
      },
    ],
  },
  {
    id: "openrouter",
    title: "OpenRouter",
    description: "Clé d'API et modèles utilisés par le RAG.",
    vars: [
      {
        key: "OPENROUTER_API_KEY",
        description: "Clé d'API OpenRouter.",
        value: "sk-or-v1-xxxxxxxxxxxxxxxxxxxxxxxx",
        secret: true,
      },
      {
        key: "OPENROUTER_MODEL",
        description: "Modèle de génération des réponses.",
        value: "deepseek/deepseek-v4-flash",
      },
      {
        key: "OPENROUTER_EMBEDDING_MODEL",
        description: "Modèle d'embeddings (indexation et recherche).",
        value: "perplexity/pplx-embed-v1-4b",
      },
      {
        key: "OPENROUTER_EMBEDDINGS_URL",
        description: "Endpoint de l'API d'embeddings.",
        value: "https://openrouter.ai/api/v1/embeddings",
        kind: "url",
      },
      {
        key: "OPENROUTER_CHUNKING_MODEL",
        description: "Modèle de découpage des documents en chunks.",
        value: "gemini-3.1-flash-lite",
      },
      {
        key: "OPENROUTER_VISION_MODEL",
        description: "Modèle de lecture des images et PDF scannés.",
        value: "gemini-3.1-flash-lite",
      },
    ],
  },
  {
    id: "reseau",
    title: "Réseau",
    description: "À renseigner seulement derrière un proxy d'entreprise.",
    vars: [
      {
        key: "HTTP_PROXY",
        description: "Proxy HTTP (peut contenir des identifiants).",
        value: "",
        secret: true,
        optional: true,
        kind: "url",
        placeholder: "http://user:password@proxy-host:3128",
      },
      {
        key: "HTTPS_PROXY",
        description: "Proxy HTTPS, prioritaire sur HTTP_PROXY.",
        value: "",
        secret: true,
        optional: true,
        kind: "url",
        placeholder: "http://user:password@proxy-host:3128",
      },
      {
        key: "SSL_CERT_PATH",
        description: "Certificat CA si le proxy inspecte le trafic SSL.",
        value: "",
        optional: true,
        placeholder: "C:\\chemin\\vers\\certificat.pem",
      },
    ],
  },
  {
    id: "stockage",
    title: "Stockage",
    description: "Dossiers utilisés par le backend.",
    vars: [
      {
        key: "UPLOAD_DIR",
        description: "Dossier des fichiers téléversés.",
        value: "",
        optional: true,
        placeholder: "C:\\chemin\\vers\\uploads",
      },
      {
        key: "CHROMA_DIR",
        description: "Dossier de la base vectorielle ChromaDB.",
        value: "",
        optional: true,
        placeholder: "C:\\chemin\\vers\\chromadb",
      },
      {
        key: "RAG_DIR",
        description: "Dossier des documents du RAG.",
        value: "",
        optional: true,
        placeholder: "C:\\chemin\\vers\\rag",
      },
    ],
  },
]

const ALL_ENV_VARS: EnvVarDef[] = ENV_GROUPS.flatMap((g) => g.vars)

const INITIAL_ENV_VALUES: Record<string, string> = Object.fromEntries(
  ALL_ENV_VARS.map((v) => [v.key, v.value])
)

function validateEnvVar(def: EnvVarDef, raw: string): string | null {
  const value = raw.trim()
  if (value === "") return def.optional ? null : "Cette variable est obligatoire."
  if (def.kind === "integer" && !(/^\d+$/.test(value) && Number(value) > 0)) {
    return "Entier strictement positif attendu."
  }
  if (def.kind === "url" && !/^https?:\/\/\S+$/i.test(value)) {
    return "Doit commencer par http:// ou https://."
  }
  return null
}


interface EnvVarRowProps {
  def: EnvVarDef
  value: string
  savedValue: string
  error: string | null
  revealed: boolean
  onChange: (value: string) => void
  onReset: () => void
  onToggleReveal: () => void
}

function EnvVarRow({
  def,
  value,
  savedValue,
  error,
  revealed,
  onChange,
  onReset,
  onToggleReveal,
}: EnvVarRowProps) {
  const modified = value !== savedValue
  const inputId = `env-${def.key}`
  const errorId = `${inputId}-error`

  return (
    <div className="grid gap-2 py-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] md:gap-6">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor={inputId} className="break-all font-mono text-xs">
            {def.key}
          </Label>
          {modified && (
            <span
              className="size-1.5 shrink-0 rounded-full bg-primary"
              title="Modifié"
            />
          )}
          {def.optional && (
            <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
              Optionnel
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">{def.description}</p>
      </div>

      <div className="min-w-0 space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            {def.options ? (
              <Select value={value} onValueChange={onChange}>
                <SelectTrigger id={inputId} className={cn(FIELD_CLASS, "w-full cursor-pointer font-mono")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {def.options.map((o) => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <>
                <Input
                  id={inputId}
                  value={value}
                  onChange={(e) => onChange(e.target.value)}
                  type={def.secret && !revealed ? "password" : "text"}
                  placeholder={def.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? errorId : undefined}
                  className={cn(FIELD_CLASS, "font-mono", def.secret && "pr-10")}
                />
                {def.secret && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={onToggleReveal}
                    aria-label={
                      revealed ? `Masquer ${def.key}` : `Afficher ${def.key}`
                    }
                    title={revealed ? "Masquer la valeur" : "Afficher la valeur"}
                    className="absolute right-1 top-1/2 size-7 -translate-y-1/2 cursor-pointer text-foreground/70 hover:text-foreground"
                  >
                    {revealed ? (
                      <EyeSlashIcon className="size-4" />
                    ) : (
                      <EyeIcon className="size-4" />
                    )}
                  </Button>
                )}
              </>
            )}
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onReset}
            aria-label={`Rétablir ${def.key}`}
            title="Rétablir la valeur enregistrée"
            className={cn("size-8 shrink-0", OUTLINE_BUTTON_CLASS, !modified && "invisible")}
          >
            <ArrowCounterClockwiseIcon className="size-4" />
          </Button>
        </div>

        {error && (
          <p id={errorId} className="flex items-center gap-1 text-xs text-destructive">
            <WarningCircleIcon className="size-3.5 shrink-0" />
            {error}
          </p>
        )}
      </div>
    </div>
  )
}

function EnvSection() {
  const [saved, setSaved] = React.useState<Record<string, string>>(INITIAL_ENV_VALUES)
  const [values, setValues] = React.useState<Record<string, string>>(INITIAL_ENV_VALUES)
  const [revealed, setRevealed] = React.useState<Set<string>>(new Set())
  const [justSaved, setJustSaved] = React.useState(false)

  const errors: Record<string, string> = {}
  for (const def of ALL_ENV_VARS) {
    const message = validateEnvVar(def, values[def.key] ?? "")
    if (message) errors[def.key] = message
  }
  const dirtyKeys = ALL_ENV_VARS.filter(
    (def) => values[def.key] !== saved[def.key]
  ).map((def) => def.key)
  const errorCount = Object.keys(errors).length
  const canSave = dirtyKeys.length > 0 && errorCount === 0

  const setValue = (key: string, value: string) => {
    setJustSaved(false)
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  const resetOne = (key: string) => {
    setJustSaved(false)
    setValues((prev) => ({ ...prev, [key]: saved[key] }))
  }

  const resetAll = () => {
    setJustSaved(false)
    setValues(saved)
  }

  const toggleReveal = (key: string) =>
    setRevealed((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  // TODO API : envoyer uniquement les clés modifiées (dirtyKeys) au backend.
  const handleSave = () => {
    if (!canSave) return
    const cleaned = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v.trim()])
    )
    setValues(cleaned)
    setSaved(cleaned)
    setJustSaved(true)
  }

  return (
    <>
      <Alert>
        <InfoIcon />
        <AlertTitle>Redémarrage nécessaire</AlertTitle>
        <AlertDescription>
          Les variables sont lues au démarrage du backend : un redémarrage sera
          nécessaire pour appliquer les changements. Les valeurs sensibles sont
          masquées par défaut.
        </AlertDescription>
      </Alert>

      {ENV_GROUPS.map((group) => (
        <Card key={group.id}>
          <CardHeader>
            <CardTitle>{group.title}</CardTitle>
            <CardDescription>{group.description}</CardDescription>
          </CardHeader>
          <CardContent className="divide-y">
            {group.vars.map((def) => (
              <EnvVarRow
                key={def.key}
                def={def}
                value={values[def.key] ?? ""}
                savedValue={saved[def.key] ?? ""}
                error={errors[def.key] ?? null}
                revealed={revealed.has(def.key)}
                onChange={(v) => setValue(def.key, v)}
                onReset={() => resetOne(def.key)}
                onToggleReveal={() => toggleReveal(def.key)}
              />
            ))}
          </CardContent>
        </Card>
      ))}

      {/* <StickyActionBar>
        <Button type="button" size="sm" onClick={handleSave} disabled={!canSave}>
          <FloppyDiskIcon className="size-4" />
          Enregistrer
        </Button>

        {dirtyKeys.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={OUTLINE_BUTTON_CLASS}
            onClick={resetAll}
          >
            <ArrowCounterClockwiseIcon className="size-4" />
            Tout annuler
          </Button>
        )}

        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:ml-auto sm:w-auto">
          {justSaved && dirtyKeys.length === 0 && (
            <span className="flex items-center gap-1 text-primary">
              <CheckCircleIcon className="size-4" weight="fill" />
              Variables enregistrées
            </span>
          )}
          {dirtyKeys.length > 0 && (
            <span className="font-medium text-foreground">
              {dirtyKeys.length} modification{dirtyKeys.length > 1 ? "s" : ""} non
              enregistrée{dirtyKeys.length > 1 ? "s" : ""}
            </span>
          )}
          {errorCount > 0 && (
            <span className="text-destructive">
              {errorCount} erreur{errorCount > 1 ? "s" : ""} à corriger
            </span>
          )}
        </div>
      </StickyActionBar> */}
    </>
  )
}

// ─── Documents ───────────────────────────────────────────────────────────────
// Liste tous les documents (table `documents`), avec recherche par nom, tri
// (date / taille) et filtre par statut (orphelin ou lié à un texte). Un
// document est "orphelin" quand aucune ligne `textes_documents` ne pointe
// vers lui (donné par GET /documents/orphelins) — dans ce cas, il peut être
// supprimé directement depuis cette liste. La colonne RAG permet d'inclure un
// document dans la base de connaissance (POST /documents/{id}/rag-include).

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

  // Document dont l'inclusion dans le RAG est en cours (indexation).
  const [documentEnCoursInclusion, setDocumentEnCoursInclusion] =
    React.useState<number | null>(null)

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: fetchDocuments,
  })

  const { data: orphanDocuments = [] } = useQuery({
    queryKey: ["documents-orphelins"],
    queryFn: fetchOrphanDocuments,
  })

  // ── Statut RAG (bulk, un seul appel pour tous les documents) ──
  const { data: ragStatus = [] } = useQuery({
    queryKey: ["documents-rag-status"],
    queryFn: fetchAllRagStatus,
  })

  const ragIncludedIds = React.useMemo(
    () =>
      new Set(
        ragStatus.filter((entry) => entry.inclus).map((entry) => entry.document_id)
      ),
    [ragStatus]
  )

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

  const includeRagMutation = useMutation({
    mutationFn: (id: number) => includeDocumentInRag(id),
    onMutate: (id) => setDocumentEnCoursInclusion(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents-rag-status"] })
    },
    onSettled: () => setDocumentEnCoursInclusion(null),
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
          <MagnifyingGlassIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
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
          <SelectTrigger className={cn(FIELD_CLASS, "w-full cursor-pointer sm:w-44")} aria-label="Trier les documents">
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
          <SelectTrigger className={cn(FIELD_CLASS, "w-full cursor-pointer sm:w-44")} aria-label="Filtrer par statut">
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
      {includeRagMutation.isError && (
        <Alert variant="destructive">
          <WarningCircleIcon />
          <AlertDescription>
            {errorMessage(
              includeRagMutation.error,
              "Échec de l'inclusion du document dans le RAG."
            )}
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
                <TableHead>RAG</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {documentsAffiches.map((doc: DocumentType) => {
                const estOrphelin = orphanIds.has(doc.id)
                const inclusDansRag = ragIncludedIds.has(doc.id)
                const inclusionEnCours = documentEnCoursInclusion === doc.id
                return (
                  <TableRow key={doc.id}>
                    <TableCell className="max-w-40 sm:max-w-64">
                      <div className="truncate font-medium">{doc.nom ?? "—"}</div>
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
                    <TableCell>
                      {inclusDansRag ? (
                        <Badge variant="secondary" className="gap-1">
                          <CheckCircleIcon
                            className="size-3.5 text-primary"
                            weight="fill"
                          />
                          Inclus
                        </Badge>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={cn("h-7 px-2", OUTLINE_BUTTON_CLASS)}
                          onClick={() => includeRagMutation.mutate(doc.id)}
                          disabled={inclusionEnCours}
                        >
                          {inclusionEnCours ? "Indexation…" : "Inclure"}
                        </Button>
                      )}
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