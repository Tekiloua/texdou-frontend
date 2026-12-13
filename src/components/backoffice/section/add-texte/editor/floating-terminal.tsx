import { type PointerEvent, type ReactNode, useEffect, useRef, useState } from "react"
import { X, Grip } from "lucide-react"

interface FloatingTerminalProps {
  title: string
  // Contrôle l'affichage global du terminal (monté/démonté par le parent).
  open: boolean
  // Le bouton fermer n'apparaît que lorsque l'animation/le traitement en
  // cours est terminé — jamais pendant qu'un flux est actif, pour éviter
  // de fermer une console dont le contenu est encore en train d'arriver.
  canClose: boolean
  onClose: () => void
  children: ReactNode
  // Position à l'écran — plusieurs terminaux peuvent coexister (analyse de
  // documents + publication), donc décalés pour ne pas se superposer.
  position?: "bottom-right" | "bottom-left"
  // Petit indicateur d'activité dans l'en-tête (point qui pulse) tant que
  // canClose est false.
  statusLabel?: string
  // Contenu additionnel affiché sous le corps du terminal (ex: bouton
  // "Réinitialiser" une fois la publication terminée).
  footer?: ReactNode
}

// Terminal flottant générique façon terminal moderne (fond card, en-tête
// avec pastilles), entièrement piloté par les variables du thème (clair/sombre) — positionné en overlay
// fixe plutôt qu'inline dans le flux du formulaire. Utilisé pour la console
// d'analyse de documents et pour l'animation de publication des chunks RAG.
export function FloatingTerminal({
  title,
  open,
  canClose,
  onClose,
  children,
  position = "bottom-right",
  statusLabel,
  footer,
}: FloatingTerminalProps) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const terminalRef = useRef<HTMLDivElement>(null)
  const [coords, setCoords] = useState<{ x: number; y: number } | null>(null)
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null)

  const onDragStart = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return
    const rect = terminalRef.current?.getBoundingClientRect()
    if (!rect) return
    dragRef.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: rect.left, originY: rect.top }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onDragMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const width = terminalRef.current?.offsetWidth ?? 440
    const height = terminalRef.current?.offsetHeight ?? 180
    setCoords({
      x: Math.max(0, Math.min(window.innerWidth - width, drag.originX + event.clientX - drag.startX)),
      y: Math.max(0, Math.min(window.innerHeight - height, drag.originY + event.clientY - drag.startY)),
    })
  }
  const onDragEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null
  }

  // Auto-scroll vers le bas à chaque nouveau contenu, comme un vrai
  // terminal qui suit la sortie en direct.
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  })

  if (!open) return null

  const positionClasses =
    position === "bottom-right" ? "right-4 bottom-4" : "left-4 bottom-4"

  return (
    <div
      ref={terminalRef}
      style={coords ? { left: coords.x, top: coords.y, right: "auto", bottom: "auto" } : undefined}
      className={`fixed ${coords ? "" : positionClasses} z-50 w-110 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-border bg-card text-card-foreground shadow-2xl ring-1 ring-foreground/5`}
      role="log"
      aria-live="polite"
    >
      {/* En-tête façon fenêtre de terminal */}
      <div className="flex cursor-grab touch-none select-none items-center justify-between gap-2 border-b border-border bg-muted px-3 py-2 active:cursor-grabbing"
        onPointerDown={onDragStart} onPointerMove={onDragMove} onPointerUp={onDragEnd} onPointerCancel={onDragEnd}>
        <div className="flex min-w-0 items-center gap-2">
          <Grip className="size-3 shrink-0 text-muted-foreground" />
          <span className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
          </span>
          <span className="ml-1.5 truncate font-mono text-[11px] text-muted-foreground">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!canClose && statusLabel && (
            <span className="flex items-center gap-1.5 text-[10px] text-primary">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
              </span>
              {statusLabel}
            </span>
          )}
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded p-1 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
              aria-label="Fermer le terminal"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Corps du terminal */}
      <div
        ref={bodyRef}
        className="max-h-64 space-y-1.5 overflow-y-auto scroll-smooth bg-card p-3 font-mono text-[11px] leading-relaxed text-foreground"
      >
        {children}
      </div>

      {footer && (
        <div className="border-t border-border bg-muted p-2.5">
          {footer}
        </div>
      )}
    </div>
  )
}