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
