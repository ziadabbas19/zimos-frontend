import type { Locale } from "@/i18n/config";

/**
 * The pictures of the product (public/product): the dashboard and the
 * storefront themselves, in Arabic and in English, at a computer's size and at
 * a phone's. The `live` ones are a merchant's own store, Khatab Group, shown
 * with the owner's consent: its figures are real, and its customers' names,
 * phones, towns and order numbers were hidden before the capture. Any new
 * capture of it hides them too. The rest are the sample store
 * (lib/sample-store.ts), for what that merchant doesn't fill in: costs and ad
 * spend. The dashboard's come in both themes; the store keeps its own colours
 * in either, and its own language. product-shots.test.ts checks that every one
 * exists.
 */

export type Device = "desk" | "phone";
export type Theme = "light" | "dark";

/**
 * What each size was captured at, and the widths it is served in: a phone's
 * middle one is for screens 720 dots wide.
 */
export const SHOT_SIZE = {
  desk: { width: 1200, height: 750, widths: [1200, 1920] },
  phone: { width: 390, height: 780, widths: [390, 585, 780] },
} as const;

export const SCREENS = {
  // Captured 1640 dots wide, on the merchant's own screen.
  home: { devices: ["desk", "phone"], themed: true, live: true, desk: [1200, 1640] },
  orders: { devices: ["desk", "phone"], themed: true, live: true, desk: [1200, 1640] },
  analytics: { devices: ["desk", "phone"], themed: true, live: true, desk: [1200, 1640] },
  editor: { devices: ["desk", "phone"], themed: true, live: true, desk: [1200, 1640] },
  store: { devices: ["desk", "phone"], themed: false, live: true },
  ads: { devices: ["desk", "phone"], themed: true, live: false },
  // The middle width is for a laptop set to 125% or 150%.
  profit: { devices: ["desk", "phone"], themed: true, live: false, desk: [1200, 1500, 1920] },
} as const satisfies Record<string, { devices: readonly Device[]; themed: boolean; live: boolean; desk?: readonly number[] }>;

export type Screen = keyof typeof SCREENS;

/**
 * The day the `live` screens were captured, in their files' names. A browser
 * keeps a picture for a week (lib/asset-cache.ts), so new ones under the old
 * names would leave a returning visitor with the old store beside the new
 * words. A new capture takes a new day.
 */
const LIVE_CAPTURE = "20261229";

/** The themes a picture was captured in: both, or none of its own. */
const themes = (themed: boolean): readonly (Theme | null)[] => (themed ? ["light", "dark"] : [null]);

export const themesOf = (screen: Screen) => themes(SCREENS[screen].themed);

/** The files of a screen, from the narrowest, with their widths. */
export function shotFiles(screen: Screen, device: Device, locale: Locale, theme: Theme | null): { file: string; width: number }[] {
  const own = SCREENS[screen];
  const widths: readonly number[] = device === "desk" && "desk" in own ? own.desk : SHOT_SIZE[device].widths;
  const name = [screen, device, locale, theme, own.live && LIVE_CAPTURE].filter(Boolean).join("-");
  return widths.map((width) => ({ file: `/product/${name}-${width}.webp`, width }));
}

export function shotSrcSet(screen: Screen, device: Device, locale: Locale, theme: Theme | null): string {
  return shotFiles(screen, device, locale, theme)
    .map(({ file, width }) => `${file} ${width}w`)
    .join(", ");
}

/**
 * Parts of the same screens, cut out to be read at the size they have there:
 * the orders table and, for a phone, the same orders as cards. Width and
 * height, which may differ where one language takes more lines than the other.
 */
export const CUTS = {
  table: { themed: true, ar: [913, 455], en: [913, 455] },
  cards: { themed: true, ar: [382, 320], en: [382, 320] },
} as const satisfies Record<string, { themed: boolean } & Record<Locale, readonly [width: number, height: number]>>;

export type Cut = keyof typeof CUTS;

export const cutThemesOf = (cut: Cut) => themes(CUTS[cut].themed);

/** The files of a cut: at its own size, and twice that for a sharper screen. */
export function cutFiles(cut: Cut, locale: Locale, theme: Theme | null): [once: string, twice: string] {
  const name = [cut, locale, theme].filter(Boolean).join("-");
  return [`/product/${name}-1x.webp`, `/product/${name}-2x.webp`];
}
