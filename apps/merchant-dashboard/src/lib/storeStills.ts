/**
 * The merchant's own store as it was last drawn, kept in this browser.
 *
 * The website page draws the store and its saved copies with the storefront
 * itself: four whole stores loaded on every visit, seconds before the first
 * showed. The storefront hands each one back as plain HTML once it is painted
 * (storefront lib/previewReport.ts), and the next visit opens on that while
 * the store is drawn again behind it.
 *
 * Kept in the browser's Cache storage, by store and by picture, and dropped
 * with the session (AuthContext logout): it can show a draft shoppers have not
 * seen. Where there is no such storage nothing is kept, and the page works as
 * it did.
 */
const SHELF = "zimos-store-stills-1";
const MADE_FROM = "X-Made-From";
const TAKEN_AT = "X-Taken-At";
/** The store, its phone and the copies beside it, for a merchant with a few stores. */
const MOST = 24;

export interface StoreStill {
  html: string;
  /** What it was drawn from (stillMark); another mark means the store has changed since. */
  madeFrom: string;
  takenAt: number;
}

const addressOf = (key: string) => `/__still/${encodeURIComponent(key)}`;

async function shelf(): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(SHELF);
  } catch {
    return null;
  }
}

export async function readStill(key: string): Promise<StoreStill | null> {
  try {
    const hit = await (await shelf())?.match(addressOf(key));
    if (!hit) return null;
    return { html: await hit.text(), madeFrom: hit.headers.get(MADE_FROM) ?? "", takenAt: Number(hit.headers.get(TAKEN_AT)) || 0 };
  } catch {
    return null;
  }
}

export async function keepStill(key: string, html: string, madeFrom: string): Promise<void> {
  try {
    const store = await shelf();
    if (!store) return;
    await store.delete(addressOf(key));
    await store.put(
      addressOf(key),
      new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", [MADE_FROM]: madeFrom, [TAKEN_AT]: String(Date.now()) } })
    );
    // Oldest first, as they were put.
    const kept = await store.keys();
    await Promise.all(kept.slice(0, Math.max(0, kept.length - MOST)).map((request) => store.delete(request)));
  } catch {
    /* a full disk or a private window: the store is drawn as before */
  }
}

export async function forgetStills(): Promise<void> {
  try {
    if (typeof caches !== "undefined") await caches.delete(SHELF);
  } catch {
    /* nothing was kept */
  }
}

/** A short mark of everything a picture was drawn from (FNV-1a): the same store has the same mark. */
export function stillMark(...parts: unknown[]): string {
  const text = JSON.stringify(parts);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `${text.length.toString(36)}-${(hash >>> 0).toString(36)}`;
}
