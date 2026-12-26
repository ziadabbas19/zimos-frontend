import type { TrackingPixelPlatform } from "@store-builder/api-client";
import { PLATFORM_META } from "./pixelPlatforms";

/** One pixel of the form: a store runs one per ad account, so the form takes several at once. */
export interface PixelRow {
  key: number;
  label: string;
  pixelId: string;
  /** Its own Conversions API token; empty takes the first pixel's. */
  capiToken: string;
  /** Google Ads (AW-) only. */
  adsConversionLabel: string;
}

/** The most one request takes (backend trackingPixelValidation.createMany). */
export const MAX_ROWS = 50;

let lastKey = 0;
export const newRow = (values: Partial<Omit<PixelRow, "key">> = {}): PixelRow => ({ key: ++lastKey, label: "", pixelId: "", capiToken: "", adsConversionLabel: "", ...values });

/**
 * The pixels in a pasted list: one per line or between commas, each with its
 * name before or after it if it has one ("Cairo account 123456789012345").
 * Empty when the text is not a list, so it is pasted as it is.
 */
export function readPixelList(platform: TrackingPixelPlatform, text: string): { label: string; pixelId: string }[] {
  const { pattern } = PLATFORM_META[platform];
  const found = new Map<string, string>();
  for (const line of text.split(/[\r\n,;،]+/)) {
    const words = line.trim().split(/\s+/).filter(Boolean);
    const ids = words.filter((word) => pattern.test(word));
    const name = words.filter((word) => !pattern.test(word)).join(" ").replace(/^[\s:|=–-]+|[\s:|=–-]+$/g, "");
    for (const id of ids) if (!found.has(id)) found.set(id, ids.length === 1 ? name.slice(0, 120) : "");
  }
  const rows = [...found].map(([pixelId, label]) => ({ pixelId, label }));
  return rows.length > 1 || rows[0]?.label ? rows : [];
}

/** What is wrong with a row's ID: not this platform's shape, or already on the store or in the form. */
export function rowProblem(platform: TrackingPixelPlatform, rows: PixelRow[], index: number, taken: ReadonlySet<string>): "invalid" | "repeated" | null {
  const id = rows[index].pixelId.trim();
  if (id === "") return null;
  if (!PLATFORM_META[platform].pattern.test(id)) return "invalid";
  return taken.has(id) || rows.some((row, i) => i < index && row.pixelId.trim() === id) ? "repeated" : null;
}

export const isAdsId = (platform: TrackingPixelPlatform, id: string) => platform === "google" && /^AW-/i.test(id.trim());

/** GA4's server API only takes a G- id; an Ads id has a conversion label instead. */
export const takesServerEvents = (platform: TrackingPixelPlatform, id: string) => !(platform === "google" && id.trim() !== "" && !/^G-/i.test(id.trim()));
