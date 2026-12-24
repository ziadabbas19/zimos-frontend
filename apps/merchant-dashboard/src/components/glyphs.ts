import { createLucideIcon } from "lucide-react";

/**
 * The few glyphs the dashboard draws itself, on lucide's grid (24 × 24,
 * round 2px strokes), so they sit beside the others as one set. Each is a
 * real lucide icon: it takes size, className and strokeWidth like the rest.
 */

/**
 * The language switch: an "A" beside an "ع", the store's two languages.
 * lucide's own (文A) draws a Chinese character no merchant here reads.
 */
export const IconLanguage = createLucideIcon("zimos-language", [
  ["path", { d: "M2.5 19 6.75 7l4.25 12", key: "latin" }],
  ["path", { d: "M4.1 15h5.3", key: "latin-bar" }],
  ["path", { d: "M20.8 8.4c-1.3-1.4-4.3-1-4.3 1 0 1.5 1.6 2.1 3.4 1.7", key: "ain-head" }],
  ["path", { d: "M19.9 11.1c-3.1.5-4.9 2.3-4.9 4.5 0 2.5 2.3 3.7 5.7 3.4", key: "ain-tail" }],
]);

/**
 * The help assistant: the chat bubble (IconChat) with a face in it. lucide's
 * robot stays the sign of what runs by itself (automations, the WhatsApp
 * bot), so the one who answers is not mistaken for them.
 */
export const IconAssistant = createLucideIcon("zimos-assistant", [
  ["path", { d: "M12 3.25c5.1 0 9 3.5 9 8s-3.9 8-9 8c-1.1 0-2.2-.2-3.2-.5L4 20.75l1.2-3.9A7.6 7.6 0 0 1 3 11.25c0-4.5 3.9-8 9-8Z", key: "bubble" }],
  ["path", { d: "M9 9.25v1.25", key: "eye-start" }],
  ["path", { d: "M15 9.25v1.25", key: "eye-end" }],
  ["path", { d: "M8.75 13.5c.8 1 1.9 1.5 3.25 1.5s2.45-.5 3.25-1.5", key: "smile" }],
]);
