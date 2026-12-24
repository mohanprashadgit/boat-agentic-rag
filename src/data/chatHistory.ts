import type { ChatSession } from './chatMock'

// Keep conversations scoped to this tab. Never send other chats as model context.
const key = 'boat.chat.v2'
function restore(): ChatSession[] {
  try {
    const rows = JSON.parse(sessionStorage.getItem(key) || '[]')
    return Array.isArray(rows)
      ? rows.filter(
          (s) => typeof s?.id === 'string' && Array.isArray(s.messages) && s.messages.length > 1,
        )
      : []
  } catch {
    return []
  }
}
export const chatHistory: { current: ChatSession[] } = { current: restore() }
export function rememberChats(rows: ChatSession[]) {
  chatHistory.current = rows
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify(
        rows.slice(0, 20).map((s) => ({
          ...s,
          messages: [
            s.messages[0],
            ...s.messages
              .slice(1)
              .slice(-30)
              .map((m) => ({ ...m, products: undefined })),
          ],
        })),
      ),
    )
  } catch {
    /* In-memory history still works when browser storage is unavailable. */
  }
}
