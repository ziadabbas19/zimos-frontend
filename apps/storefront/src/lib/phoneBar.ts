/**
 * How the parts pinned to the bottom of the store look, out of the workspace's
 * `themeSettings`. Each is opt-in; a store that saved nothing keeps the plain
 * bars it always had.
 *
 *   mobileToolbar: true                   the bar along the bottom of a phone
 *   toolbar: { style: "floating",         … as a floating card: home, sections,
 *              offer: { label, href } }     the store's offers raised in the
 *                                           middle, search and WhatsApp
 *   buyBar: { style: "card" }             the product page's buy bar with the
 *                                           product on it, on every screen
 *
 * Read by components/shell/ThemeChrome and components/product/ProductLanding.
 */

import { whatsappNumber } from "./egypt";

type Blob = Record<string, unknown>;

const objectOf = (value: unknown): Blob | null => (value && typeof value === "object" && !Array.isArray(value) ? (value as Blob) : null);
const words = (value: unknown, max: number): string => (typeof value === "string" ? value.trim().slice(0, max) : "");

export interface FloatingToolbar {
  /** The raised button in the middle; null when the store named none. */
  offer: { label: string; href: string } | null;
}

/** The phone bar's floating look, or null for the plain bar. */
export function floatingToolbarOf(themeSettings: unknown): FloatingToolbar | null {
  const toolbar = objectOf(objectOf(themeSettings)?.toolbar);
  if (toolbar?.style !== "floating") return null;
  const offer = objectOf(toolbar.offer);
  const label = words(offer?.label, 20);
  const href = words(offer?.href, 300);
  return { offer: label && href ? { label, href } : null };
}

/** Whether the product page's buy bar is the card; its words are the store's own (lib/storeWords). */
export function buyBarIsCard(themeSettings: unknown): boolean {
  return objectOf(objectOf(themeSettings)?.buyBar)?.style === "card";
}

/** The chat link behind a WhatsApp button: the floating button's number and message, else the store's WhatsApp account. */
export function whatsappHrefOf(general: { floatingWhatsapp: { phone: string; message: string } | null; social: { whatsapp?: string } }): string | null {
  // As the floating button reads it: 010… is Egypt's, and a number of no country opens no chat.
  const digits = whatsappNumber(general.floatingWhatsapp?.phone ?? "");
  if (digits) {
    const message = general.floatingWhatsapp?.message;
    return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  }
  const link = general.social.whatsapp ?? "";
  return /^https:\/\//i.test(link) ? link : null;
}
