import { AgentAssistantIcon } from "./AgentAssistantIcon"
import { TAssistantIcon } from "./TAssistantIcon"
import { RobotAssistantIcon } from "./RobotAssistantIcon"
import { ChatBubbleIcon } from "./ChatBubbleIcon"
import { AICoreIcon } from "./AICoreIcon"

/** Registre unique : ajouter un fichier SVG puis une entrée pour une nouvelle variante. */
export const CHATBOT_ICON_VARIANTS = [
  { id: "agent", label: "Agent", description: "Silhouette d'agent documentaire", Component: AgentAssistantIcon },
  { id: "t-assistant", label: "T Assistant", description: "Identité TEXDOU", Component: TAssistantIcon },
  { id: "robot", label: "Robot Assistant", description: "Visage robotique", Component: RobotAssistantIcon },
  { id: "chat-bubble", label: "Chat Bubble", description: "Bulle expressive", Component: ChatBubbleIcon },
  { id: "ai-core", label: "AI Core", description: "Noyau géométrique", Component: AICoreIcon },
] as const

export type ChatbotIconVariant = (typeof CHATBOT_ICON_VARIANTS)[number]["id"]
export const DEFAULT_CHATBOT_ICON: ChatbotIconVariant = "agent"

export function isChatbotIconVariant(value: string): value is ChatbotIconVariant {
  return CHATBOT_ICON_VARIANTS.some((variant) => variant.id === value)
}
