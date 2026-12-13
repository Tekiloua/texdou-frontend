import type { SVGProps } from "react"
import { CHATBOT_ICON_VARIANTS, DEFAULT_CHATBOT_ICON } from "./icons"
import { useChatbotIconStore } from "@/store/chatbot-icon-store"

/** Icône commune : la sélection change immédiatement partout dans le chatbot. */
export function ChatbotIcon({ className = "size-7 text-primary", ...props }: SVGProps<SVGSVGElement>) {
  const selected = useChatbotIconStore((state) => state.iconVariant)
  const Icon = (CHATBOT_ICON_VARIANTS.find((item) => item.id === selected)
    ?? CHATBOT_ICON_VARIANTS.find((item) => item.id === DEFAULT_CHATBOT_ICON)!).Component
  return <Icon className={className} {...props} />
}
