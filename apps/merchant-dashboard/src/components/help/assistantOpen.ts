import { useSyncExternalStore } from "react";

/**
 * Whether the assistant's conversation is open. Kept outside the components
 * because its button is at the foot of the side menu (shell/SidebarTools) and
 * the conversation is beside the page (HelpChat).
 */
let open = false;
const listeners = new Set<() => void>();

function set(next: boolean): void {
  if (open === next) return;
  open = next;
  for (const listener of listeners) listener();
}

export const openAssistant = () => set(true);
export const closeAssistant = () => set(false);

export function useAssistantOpen(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    () => open
  );
}

export const loadPanel = () => import("./HelpPanel");

/** Read while the button is pointed at. A failed early load is not an error: opening it tries again. */
export const warmAssistant = () => void loadPanel().catch(() => {});
