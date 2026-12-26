/**
 * The assistant a merchant is connecting (pages/ConnectAssistantPage), kept for
 * this tab while they sign in: Claude or ChatGPT opened the page with who it is
 * in the address, and Google's way back does not carry it. Forgotten once the
 * page opens signed in.
 */

const KEY = "zimos.pendingAssistant";
export const CONNECT_ASSISTANT_PATH = "/connect/assistant";

export function rememberPendingAssistant(search: string): void {
  if (!new URLSearchParams(search).get("client_id")) return;
  try {
    sessionStorage.setItem(KEY, search);
  } catch {
    // Not kept: pressing Connect in the assistant again opens the page signed in.
  }
}

export function clearPendingAssistant(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing kept.
  }
}

/** Back to the page, or null when none is waiting. */
export function pendingAssistantPath(): string | null {
  try {
    const search = sessionStorage.getItem(KEY);
    return search?.startsWith("?") ? `${CONNECT_ASSISTANT_PATH}${search}` : null;
  } catch {
    return null;
  }
}
