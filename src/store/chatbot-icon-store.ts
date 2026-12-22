import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  DEFAULT_CHATBOT_ICON,
  isChatbotIconVariant,
  type ChatbotIconVariant,
} from "@/components/backoffice/chatbot/icons"

interface ChatbotIconState {
  iconVariant: ChatbotIconVariant
  setIconVariant: (variant: ChatbotIconVariant) => void
}

/** Préférence locale indépendante des thèmes de couleur. */
export const useChatbotIconStore = create<ChatbotIconState>()(
  persist(
    (set) => ({
      iconVariant: DEFAULT_CHATBOT_ICON,
      setIconVariant: (iconVariant) => set({ iconVariant }),
    }),
    {
      name: "texdou-chatbot-icon",
      version: 2,
      migrate: (persistedState, version) => {
        const stored = (persistedState as Partial<ChatbotIconState> | null) ?? null
        if (version < 2) {
          return {
            ...stored,
            iconVariant: DEFAULT_CHATBOT_ICON,
          }
        }
        return stored as ChatbotIconState
      },
      merge: (persisted, current) => {
        const stored = persisted as Partial<ChatbotIconState> | null
        return {
          ...current,
          iconVariant:
            typeof stored?.iconVariant === "string" && isChatbotIconVariant(stored.iconVariant)
              ? stored.iconVariant
              : DEFAULT_CHATBOT_ICON,
        }
      },
    }
  )
)
