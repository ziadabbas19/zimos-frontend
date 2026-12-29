/**
 * The stores the site shows are the template library's own, drawn by the
 * storefront itself (see GALLERY below).
 *
 * Looks 23 (Atelier) and 24 (Cradle) are the library's own designs, and 25
 * (Naré) is a merchant's store built of the two, so they ask for no credit;
 * every other look is an imported design whose licence asks for one
 * (SHOT_CREDITS). 26 (Khatab) wears 15's header and footer, so its credit is 15's.
 *
 * Looks 07 (Fruitables) and 11 (Swanky) are not shown anywhere: the licence
 * of the pictures inside them is unclear (the owner, 2026-10-23).
 */

/** ZIMOS's own templates among the looks shown: no credit. */
export const OWN_LOOKS: readonly string[] = ["23", "24", "25"];

/**
 * The credit each imported look's licence asks for wherever its design is
 * shown, copied from the storefront's XS_CREDITS
 * (apps/storefront/src/lib/xsShell.ts; store-shots.test.ts keeps the two
 * equal), with a link to the licence where it is a Creative Commons one.
 * Written on the credits page (app/[locale]/credits), linked from every
 * page's footer, it covers every imported look on the site. ZIMOS's own
 * looks (OWN_LOOKS) have none.
 */
export const SHOT_CREDITS: Record<string, { name: string; author: string; href: string; licence: string; licenceHref?: string }> = {
  "01": { name: "Coza Store", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "02": { name: "Furni", author: "Untree.co", href: "https://untree.co", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "03": { name: "Kaira", author: "TemplatesJungle", href: "https://templatesjungle.com", licence: "free with attribution" },
  "04": { name: "Ashion", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "05": { name: "Male Fashion", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "06": { name: "EShopper", author: "HTML Codex", href: "https://htmlcodex.com", licence: "CC BY 4.0", licenceHref: "https://creativecommons.org/licenses/by/4.0/" },
  "08": { name: "Karma", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "09": { name: "Pillowmart", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "10": { name: "Estore", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "12": { name: "MiniStore", author: "TemplatesJungle", href: "https://templatesjungle.com", licence: "free with attribution" },
  "13": { name: "Watch", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "14": { name: "Famms", author: "html.design", href: "https://html.design", licence: "free with attribution" },
  "15": { name: "Electro", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "16": { name: "Tailstore", author: "Spacema Dev", href: "https://github.com/spacemadev", licence: "MIT" },
  "17": { name: "Tropika", author: "html.design", href: "https://html.design", licence: "free with attribution" },
  "18": { name: "Feane", author: "html.design", href: "https://html.design", licence: "free with attribution" },
  "19": { name: "Tasty", author: "FreeHTML5.co", href: "https://freehtml5.co", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "20": { name: "Restoran", author: "HTML Codex", href: "https://htmlcodex.com", licence: "CC BY 4.0", licenceHref: "https://creativecommons.org/licenses/by/4.0/" },
  "21": { name: "Restaurant", author: "ThemeWagon", href: "https://themewagon.com", licence: "GPL v3" },
  "26": { name: "Electro", author: "Colorlib", href: "https://colorlib.com", licence: "CC BY 3.0", licenceHref: "https://creativecommons.org/licenses/by/3.0/" },
  "22": { name: "Automark", author: "Themefisher", href: "https://themefisher.com", licence: "MIT" },
};

/**
 * The stores of the gallery: every template of the platform's library as a
 * whole store, captured from the storefront itself wearing the template with
 * its own demo catalogue — the home page from top to bottom on a 1280px
 * screen and on a 390px phone, in Arabic and in English (public/stores/full),
 * and the top of each as the gallery's card (public/stores/card). Best first,
 * a different kind each: the first six are the ones shown before "show every
 * store". The merchants' stores (LIVE_STORES), Naré's and Khatab's, are the
 * second and the third, each under the name of what it sells (the owner,
 * 2026-12-29). Looks 23 and 24, ZIMOS's own, are left out (the
 * owner, 2026-12-28); their pictures stay in public/stores.
 *
 * A store's kind is its template's category in the platform's own list, with
 * the single-product store among electronics (it sells a watch) and the
 * general one under "other".
 */
export const STORE_KINDS = ["fashion", "home", "food", "electronics", "kids", "other"] as const;
export type StoreKind = (typeof STORE_KINDS)[number];

export const GALLERY: readonly { look: string; kind: StoreKind }[] = [
  { look: "19", kind: "food" },
  { look: "25", kind: "fashion" },
  { look: "26", kind: "home" },
  { look: "12", kind: "electronics" },
  { look: "10", kind: "fashion" },
  { look: "20", kind: "food" },
  { look: "02", kind: "home" },
  { look: "18", kind: "food" },
  { look: "03", kind: "fashion" },
  { look: "13", kind: "electronics" },
  { look: "17", kind: "food" },
  { look: "01", kind: "fashion" },
  { look: "05", kind: "fashion" },
  { look: "14", kind: "fashion" },
  { look: "15", kind: "electronics" },
  { look: "04", kind: "fashion" },
  { look: "21", kind: "food" },
  { look: "08", kind: "fashion" },
  { look: "22", kind: "other" },
  { look: "16", kind: "fashion" },
  { look: "06", kind: "fashion" },
  { look: "09", kind: "home" },
];

/** How many stores the gallery shows before it is asked for all of them. */
export const GALLERY_FIRST = 6;

/** Every look of the gallery, in its order. */
export const GALLERY_LOOKS: readonly string[] = GALLERY.map((store) => store.look);

/**
 * A gallery store's picture: `card` is the top of its home page (720x450 on a
 * computer, 260x520 on a phone), `full` the whole page (1200 and 520 wide).
 */
export function galleryShot(look: string, locale: string, device: "desk" | "phone", size: "card" | "full"): string {
  return `/stores/${size}/look-${look}-${locale === "ar" ? "ar" : "en"}-${device}.webp`;
}

/**
 * The looks that are a merchant's own store, open and selling on ZIMOS, and
 * where it is: its card says so and shows the live page itself
 * (public/stores/live, one picture for both languages, as a store speaks its
 * own), and the viewer leads to it. Only a store that runs on ZIMOS belongs
 * here, and only while its merchant agrees to it.
 */
export const LIVE_STORES: Readonly<Record<string, { id: string; host: string }>> = {
  "25": { id: "nare", host: "www.nare-eg.store" },
  "26": { id: "khatab", host: "www.khatab-group.shop" },
};

/** A gallery store's picture on its card: the live page of a merchant's own, else the top of the template. */
export function cardShot(look: string, locale: string, device: "desk" | "phone"): string {
  const live = LIVE_STORES[look];
  return live ? `/stores/live/${live.id}-${device}.webp` : galleryShot(look, locale, device, "card");
}

/**
 * The opening's stores (components/store-stage.tsx), a different trade each and
 * under its name: men's fashion first, the café, then the two merchants'
 * stores, Khatab's and Naré's, as they are live (the owner, 2026-12-29), and
 * after them the rest. `byKind` ones go by their kind's name, which is wider
 * than their template's own.
 */
export const HERO_STORES: readonly { look: string; kind: StoreKind; byKind?: true }[] = [
  { look: "05", kind: "fashion" },
  { look: "19", kind: "food" },
  { look: "26", kind: "home" },
  { look: "25", kind: "fashion" },
  { look: "12", kind: "electronics", byKind: true },
  { look: "02", kind: "home", byKind: true },
  { look: "17", kind: "food" },
  { look: "22", kind: "other" },
];

/**
 * An opening store's picture. `large` is for a computer's window alone, 1200
 * wide. Look 05's phone shows the goods further down its page: its first
 * screen cuts the man in it and writes over him.
 */
export function heroShot(look: string, locale: string, shot: "desk" | "large" | "phone"): string {
  const live = LIVE_STORES[look];
  if (live) return `/stores/live/${live.id}-${shot === "large" ? "desk-large" : shot}.webp`;
  if (shot === "large") return galleryShot(look, locale, "desk", "full");
  if (look === "05" && shot === "phone") return `/stores/card/look-05-${locale === "ar" ? "ar" : "en"}-goods.webp`;
  return galleryShot(look, locale, shot, "card");
}

/**
 * The wall of stores behind the opening's words (components/store-wall.tsx),
 * by column. Templates alone, never a merchant's own store (the owner,
 * 2026-12-29). The third column stands behind the words, where little of it is
 * seen, and the last is far from the first: both repeat pictures already there.
 */
export const HERO_WALL: readonly (readonly string[])[] = [
  ["01", "18", "02", "05", "17"],
  ["10", "13", "03", "12", "14"],
  ["02", "17", "05", "18", "01"],
  ["12", "14", "15", "10", "03"],
  ["17", "05", "01", "02", "18"],
];
