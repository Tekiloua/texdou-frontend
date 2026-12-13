import api from "./client"

// ─── Conversations & Messages (chatbot) ────────────────────────────────────
export type MessageRoleApi = "user" | "assistant"

export interface MessageRecord {
  id: number
  conversation_id: number
  role: MessageRoleApi
  contenu: string
  created_at: string
}

export interface ConversationRecord {
  id: number
  titre: string | null
  user_id: number
  created_at: string
  updated_at: string
}

export interface ConversationDetailRecord extends ConversationRecord {
  messages: MessageRecord[]
}

export interface ChatResponsePayload {
  user_message: MessageRecord
  assistant_message: MessageRecord
}

export const fetchConversations = () =>
  api.get<ConversationRecord[]>("/conversations").then((r) => r.data)

export const fetchConversationById = (id: number) =>
  api
    .get<ConversationDetailRecord>(`/conversations/${id}`)
    .then((r) => r.data)

export const createConversationRequest = (data?: { titre?: string | null }) =>
  api
    .post<ConversationRecord>("/conversations", data ?? {})
    .then((r) => r.data)

export const updateConversationRequest = (
  id: number,
  data: { titre?: string | null }
) =>
  api
    .put<ConversationRecord>(`/conversations/${id}`, data)
    .then((r) => r.data)

export const deleteConversationRequest = (id: number) =>
  api.delete(`/conversations/${id}`).then((r) => r.data)

export const deleteConversationsRequest = (ids: number[]) =>
  api.delete("/conversations", { data: { ids } }).then((r) => r.data)

export const sendMessageRequest = (
  conversationId: number,
  contenu: string,
  texteIds?: number[]
) =>
  api
    .post<ChatResponsePayload>(`/conversations/${conversationId}/messages`, {
      contenu,
      ...(texteIds !== undefined ? { texte_ids: texteIds } : {}),
    })
    .then((r) => r.data)