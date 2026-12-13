import { useEffect, useMemo, useRef, useState } from "react"
import type { RefObject } from "react"
import { Check, Copy, Loader2, Sparkles } from "lucide-react"
import { ChatbotIcon } from "./ChatbotIcon"
import MarkdownIt from "markdown-it"
import DOMPurify from "dompurify"
import type { MessageRecord } from "@/api/api"

// ── Types (côté affichage) ────────────────────────────────────────────────────

export type MessageRole = "user" | "bot"

export interface Message {
  id: string | number
  role: MessageRole
  text: string
  ts: Date
}

export function toDisplayMessage(m: MessageRecord): Message {
  return {
    id: m.id,
    role: m.role === "assistant" ? "bot" : "user",
    text: m.contenu,
    ts: new Date(m.created_at),
  }
}

function formatTime(date: Date): string {
  return new Date(date).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

// ── ReasoningIndicator ───────────────────────────────────────────────────────
// Affiché tant que la réponse de l'assistant n'est pas encore disponible.
// Icône qui pulse + libellé à effet "shimmer" dont le texte tourne, dans le
// style des indicateurs de réflexion de Claude.

const REASONING_PHRASES = [
  "Réflexion en cours",
  "Analyse de la demande",
  "Préparation de la réponse",
]

// Exporté pour être injecté une seule fois au niveau racine (voir chatbot.tsx).
export const SHIMMER_STYLE = `
.shimmer-text {
  background: linear-gradient(90deg, var(--muted-foreground) 25%, var(--foreground) 50%, var(--muted-foreground) 75%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  animation: shimmer-move 1.6s linear infinite;
}
@keyframes shimmer-move {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}
`

function ReasoningIndicator() {
  const [phraseIndex, setPhraseIndex] = useState<number>(0)

  useEffect(() => {
    const id = setInterval(() => {
      setPhraseIndex((i) => (i + 1) % REASONING_PHRASES.length)
    }, 1900)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="mb-3 flex items-end gap-2">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10">
        <ChatbotIcon className="size-7 text-primary" />
      </div>
      <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm border bg-card px-4 py-3">
        <Sparkles size={13} className="shrink-0 animate-pulse text-primary" />
        <span className="shimmer-text text-xs font-medium">
          {REASONING_PHRASES[phraseIndex]}…
        </span>
      </div>
    </div>
  )
}

// ── MarkdownContent ───────────────────────────────────────────────────────────
// Rendu markdown des réponses de l'assistant via markdown-it (le LLM est
// instruit pour répondre en Markdown). Le HTML généré est assaini avec
// DOMPurify avant injection dans le DOM.

const markdownRenderer = new MarkdownIt({
  html: false, // ignore les balises HTML brutes présentes dans le texte
  linkify: true, // transforme automatiquement les URLs en liens
  breaks: true, // un retour à la ligne simple devient <br>
})

// Ouvre les liens dans un nouvel onglet, avec rel de sécurité
const defaultLinkRender =
  markdownRenderer.renderer.rules.link_open ||
  ((tokens, idx, options, _env, self) => self.renderToken(tokens, idx, options))

markdownRenderer.renderer.rules.link_open = (
  tokens,
  idx,
  options,
  env,
  self
) => {
  tokens[idx].attrSet("target", "_blank")
  tokens[idx].attrSet("rel", "noopener noreferrer")
  return defaultLinkRender(tokens, idx, options, env, self)
}

// Coloration ciblée des références juridiques, sans modifier le texte du LLM.
// Les documents suivent la couleur primaire du thème, les références d'articles
// la couleur secondaire de visualisation (--chart-3), définie par les thèmes.
// On travaille sur les tokens Markdown (pas sur le HTML) pour ne pas altérer
// les liens, les blocs de code, ni la sanitisation DOMPurify.
const DOCUMENT_REFERENCE_RE = /\b(?:code\s+des\s+douanes|(?:décret|arrêté|loi|ordonnance|décision|circulaire|instruction|avis|note(?:\s+de\s+service)?|règlement)\s+n\s*[°ºo]\s*[\p{L}\p{N}][\p{L}\p{N}./_\-]*(?:\s+du\s+\d{1,2}\s+[\p{L}]+\s+\d{4})?)/giu
const ARTICLE_REFERENCE_RE = /\b(?:articles?\s+(?:L\.?\s*|R\.?\s*|D\.?\s*)?\d+(?:[\-./]\d+)*(?:\s*(?:à|et|,|au)\s*(?:articles?\s+)?(?:L\.?\s*|R\.?\s*|D\.?\s*)?\d+(?:[\-./]\d+)*)*|chapitre\s+(?:[IVXLCDM]+|\d+)|section\s+\d+)\b/giu
const SOURCE_HEADING_RE = /^(?:sources?(?:\s+(?:juridiques|consultées|utilisées|documentaires))?|références?(?:\s+(?:juridiques|documentaires))?)\s*:?$/iu

type HighlightKind = "document" | "source"

function colorizeLegalText(content: string, sourceList = false): string {
  // markdown-it fournit déjà l'échappement HTML ; ne jamais injecter le texte
  // du modèle brut dans une balise.
  const escape = markdownRenderer.utils.escapeHtml
  if (!content.trim()) return escape(content)

  // Dans une liste explicitement intitulée « Sources » / « Références »,
  // chaque entrée est une référence. Les liens conservent leur comportement.
  if (sourceList) {
    return `<span class="texdou-source-ref">${escape(content)}</span>`
  }

  const matches: { start: number; end: number; kind: HighlightKind }[] = []
  for (const [regex, kind] of [
    [DOCUMENT_REFERENCE_RE, "document"],
    [ARTICLE_REFERENCE_RE, "source"],
  ] as const) {
    regex.lastIndex = 0
    for (const match of content.matchAll(regex)) {
      matches.push({ start: match.index, end: match.index + match[0].length, kind })
    }
  }
  if (matches.length === 0) return escape(content)

  matches.sort((a, b) => a.start - b.start || b.end - a.end)
  let cursor = 0
  let html = ""
  for (const match of matches) {
    if (match.start < cursor) continue
    html += escape(content.slice(cursor, match.start))
    const cssClass = match.kind === "document" ? "texdou-document-ref" : "texdou-source-ref"
    html += `<span class="${cssClass}">${escape(content.slice(match.start, match.end))}</span>`
    cursor = match.end
  }
  return html + escape(content.slice(cursor))
}

// Marquer uniquement les entrées de liste sous un titre « Sources » ou
// « Références ». Ne pas colorer des paragraphes explicatifs entiers.
markdownRenderer.core.ruler.push("texdou-source-list", (state) => {
  let sourceHeadingLevel: number | null = null
  let listDepth = 0
  for (let i = 0; i < state.tokens.length; i++) {
    const token = state.tokens[i]
    if (token.type === "heading_open") {
      const level = Number(token.tag.slice(1))
      if (sourceHeadingLevel !== null && level <= sourceHeadingLevel) {
        sourceHeadingLevel = null
      }
      const title = state.tokens[i + 1]
      if (title?.type === "inline" && SOURCE_HEADING_RE.test(title.content.replace(/[*_`]/g, "").trim())) {
        sourceHeadingLevel = level
      }
    }
    // Certains modèles écrivent « **Sources :** » comme un simple paragraphe.
    if (token.type === "paragraph_open") {
      const label = state.tokens[i + 1]
      if (label?.type === "inline" && SOURCE_HEADING_RE.test(label.content.replace(/[*_`]/g, "").trim())) {
        sourceHeadingLevel = 7 // actif pour les listes suivantes, jusqu'au prochain titre
      }
    }
    if (token.type === "bullet_list_open" || token.type === "ordered_list_open") listDepth++
    if (token.type === "bullet_list_close" || token.type === "ordered_list_close") listDepth--
    if (token.type === "inline" && sourceHeadingLevel !== null && listDepth > 0) {
      for (const child of token.children ?? []) {
        if (child.type === "text") {
          child.meta = { ...child.meta, texdouSourceList: true }
        }
      }
    }
  }
})

markdownRenderer.renderer.rules.text = (tokens, idx) =>
  colorizeLegalText(tokens[idx].content, tokens[idx].meta?.texdouSourceList === true)

function MarkdownContent({ text }: { text: string }) {
  const html = useMemo(() => {
    const rawHtml = markdownRenderer.render(text)
    return DOMPurify.sanitize(rawHtml)
  }, [text])

  return (
    <div
      className="markdown-content min-w-0 space-y-3 break-words text-[13.5px] leading-[1.75] text-card-foreground sm:text-sm [&_.texdou-document-ref]:font-semibold [&_.texdou-document-ref]:text-primary [&_.texdou-source-ref]:font-semibold [&_.texdou-source-ref]:text-[color:var(--chart-3)] [&_a]:font-medium [&_a]:text-primary [&_a]:underline [&_a]:decoration-primary/35 [&_a]:underline-offset-[3px] [&_a:hover]:decoration-primary [&_blockquote]:my-3 [&_blockquote]:border-l-[3px] [&_blockquote]:border-primary/45 [&_blockquote]:bg-muted/40 [&_blockquote]:py-2 [&_blockquote]:pl-3 [&_blockquote]:pr-2 [&_blockquote]:text-muted-foreground [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em] [&_em]:italic [&_h1]:mb-2 [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-bold [&_h1]:tracking-tight [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-bold [&_h2]:tracking-tight [&_h3]:mb-1.5 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_hr]:my-4 [&_hr]:border-border/70 [&_li]:pl-0.5 [&_li]:leading-relaxed [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5 [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-border/70 [&_pre]:bg-muted/60 [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-xs [&_strong]:font-semibold [&_table]:my-3 [&_table]:block [&_table]:w-full [&_table]:overflow-x-auto [&_table]:text-xs [&_td]:border [&_td]:border-border/70 [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-border/70 [&_th]:bg-muted/70 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

// ── TypewriterText ────────────────────────────────────────────────────────────
// Révèle progressivement le texte final d'un message (au lieu de l'afficher
// d'un coup) pour simuler une frappe, comme sur Claude.ai. Le texte final est
// déjà disponible (pas de vrai streaming réseau) — l'animation est purement
// côté client.

interface TypewriterTextProps {
  text: string
  onDone?: () => void
}

function TypewriterText({ text, onDone }: TypewriterTextProps) {
  const [count, setCount] = useState<number>(0)
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    setCount(0)
    if (!text) return

    // Nombre de caractères ajoutés par tick, borné pour que les messages
    // longs ne prennent pas une éternité à s'afficher.
    const step = Math.max(1, Math.round(text.length / 72))
    const id = setInterval(() => {
      // Ne déclenche aucun callback parent dans l'updater React.
      setCount((c) => Math.min(c + step, text.length))
    }, 100)

    return () => clearInterval(id)
  }, [text])

  // Les callbacks parent ne doivent être invoqués qu'après le rendu React.
  useEffect(() => {
    if (text.length > 0 && count >= text.length) {
      onDoneRef.current?.()
    }
  }, [count, text])

  const isTyping = count < text.length

  return (
    <span className="relative">
      <MarkdownContent text={text.slice(0, count)} />
      {isTyping && (
        <span className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-0.5 animate-pulse bg-primary align-middle" />
      )}
    </span>
  )
}

// ── CopyButton ────────────────────────────────────────────────────────────────
// Copie le texte brut du message dans le presse-papiers, avec un petit
// feedback visuel (icône qui devient une coche pendant ~1.5s).

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState<boolean>(false)

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Presse-papiers indisponible (permissions, contexte non sécurisé…) :
      // on ignore silencieusement, ce n'est pas une action critique.
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      aria-label="Copier le message"
      className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      {copied ? (
        <Check size={12} className="text-primary" />
      ) : (
        <Copy size={12} />
      )}
    </button>
  )
}

// ── MessageBubble ─────────────────────────────────────────────────────────────

interface MessageBubbleProps {
  msg: Message
  isAnimating?: boolean
  onAnimationDone?: () => void
}

function MessageBubble({
  msg,
  isAnimating,
  onAnimationDone,
}: MessageBubbleProps) {
  const isUser = msg.role === "user"
  return (
    <div
      className={`mb-3 flex items-end gap-2 ${isUser ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isUser && (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10">
          <ChatbotIcon className="size-7 text-primary" />
        </div>
      )}
      <div className="flex max-w-[85%] flex-col gap-0.5 sm:max-w-[78%]">
        <div
          className={
            isUser
              ? "rounded-2xl rounded-tr-sm bg-primary px-4 py-2 text-sm leading-relaxed break-words text-primary-foreground"
              : "rounded-2xl rounded-tl-sm border bg-card px-4 py-2 text-card-foreground"
          }
        >
          {isUser ? (
            msg.text
          ) : isAnimating ? (
            <TypewriterText text={msg.text} onDone={onAnimationDone} />
          ) : (
            <MarkdownContent text={msg.text} />
          )}
        </div>

        <div
          className={`flex items-center gap-1 px-1 ${isUser ? "flex-row-reverse" : "flex-row"}`}
        >
          <span className="text-[10px] text-muted-foreground">
            {formatTime(msg.ts)}
          </span>

          <CopyButton text={msg.text} />
        </div>
      </div>
    </div>
  )
}

// ── WelcomeScreen ─────────────────────────────────────────────────────────────

interface WelcomeScreenProps {
  onSend: (text: string) => void
}

function WelcomeScreen({ onSend: _onSend }: WelcomeScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-4 text-center sm:px-6 sm:py-6">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 sm:h-16 sm:w-16">
        <ChatbotIcon className="size-10 text-primary sm:size-12" />
      </div>
      <h2 className="mb-1 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        Comment puis-je vous aider ?
      </h2>
      <p className="mb-8 max-w-sm text-sm text-muted-foreground">
        Posez-moi n'importe quelle question, je suis là pour vous assister.
      </p>
    </div>
  )
}

// ── BigLoader ─────────────────────────────────────────────────────────────────
// Affiché en plein écran de la zone de chat pendant la création de la
// conversation et l'attente de la toute première réponse de l'assistant.

function BigLoader() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-8 text-center sm:px-6 sm:py-12">
      <div className="relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-2xl bg-primary opacity-40" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-primary/10 sm:h-16 sm:w-16">
          <ChatbotIcon className="size-11 text-primary sm:size-12" />
        </div>
      </div>
      <div>
        <p className="text-base font-semibold text-foreground">
          L'assistant réfléchit…
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Préparation de votre conversation
        </p>
      </div>
      <div className="flex items-center gap-1.5">
        {([0, 1, 2] as const).map((i) => (
          <span
            key={i}
            className="h-2 w-2 animate-bounce rounded-full bg-primary"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  )
}

// ── MessageList ───────────────────────────────────────────────────────────────
// Composant exporté : orchestre l'état "vide / chargement / messages" du
// corps de la conversation. Toute la logique d'affichage vit ici, ChatPanel
// ne fait que lui transmettre son état.

interface MessageListProps {
  activeId: number | null
  isStartingConversation: boolean
  isLoadingConversation: boolean
  hasMessages: boolean
  messages: Message[]
  typing: boolean
  animatingId: string | number | null
  onAnimationDone: () => void
  error: string | null
  onSend: (text: string) => void
  bottomRef: RefObject<HTMLDivElement | null>
}

export function MessageList({
  activeId,
  isStartingConversation,
  isLoadingConversation,
  hasMessages,
  messages,
  typing,
  animatingId,
  onAnimationDone,
  error,
  onSend,
  bottomRef,
}: MessageListProps) {
  if (isStartingConversation) return <BigLoader />

  if (activeId !== null && isLoadingConversation) {
    return (
      <div className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 size={16} className="animate-spin" />
        Chargement de la conversation…
      </div>
    )
  }

  if (!hasMessages) return <WelcomeScreen onSend={onSend} />

  return (
    <div>
      {messages.map((msg) => (
        <MessageBubble
          key={msg.id}
          msg={msg}
          isAnimating={msg.id === animatingId}
          onAnimationDone={onAnimationDone}
        />
      ))}
      {typing && <ReasoningIndicator />}
      {error !== null && (
        <div className="my-2 text-center">
          <span className="rounded-full bg-destructive/10 px-3 py-1.5 text-xs text-destructive">
            {error}
          </span>
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  )
}