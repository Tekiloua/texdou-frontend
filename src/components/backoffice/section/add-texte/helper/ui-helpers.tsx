import React from "react"
import { Link } from "react-router"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Plus } from "lucide-react"

// Classes partagées : champs et boutons bien visibles (tokens shadcn).
// Mêmes classes que la page "Statut de texte" — à importer depuis ici dans
// toutes les sections du formulaire pour garder un rendu cohérent.
export const INPUT =
  "border border-solid border-foreground/30 bg-background shadow-xs focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/25"
export const BTN_PRIMARY =
  "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
export const BTN_OUTLINE =
  "border border-solid border-foreground/30 bg-background text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground"
export const BTN_DESTRUCTIVE =
  "bg-destructive text-white shadow-xs hover:bg-destructive/90"

interface SectionCardProps {
  icon: React.ReactNode
  title: string
  subtitle?: string
  action?: React.ReactNode
  children: React.ReactNode
}

function SectionCard({ icon, title, subtitle, action, children }: SectionCardProps) {
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-start justify-between gap-3 border-b px-5 py-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            {icon}
          </span>
          <div>
            <h2 className="text-base font-semibold leading-tight">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
        </div>
        {action}
      </div>
      <div className="px-5 py-4">{children}</div>
    </Card>
  )
}

// ─── Bouton "Ajouter" (lien vers le formulaire de création) ──────────────────

function AddLinkButton({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className={`inline-flex h-8 shrink-0 items-center gap-1 rounded-md px-3 text-xs font-medium transition-colors ${BTN_OUTLINE}`}
    >
      <Plus className="size-3.5" />
      {label}
    </Link>
  )
}

// ─── FieldLabel ───────────────────────────────────────────────────────────────

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string
  children: React.ReactNode
}) {
  return (
    <Label htmlFor={htmlFor} className="mb-2 block">
      {children}
    </Label>
  )
}

export { SectionCard, AddLinkButton, FieldLabel }