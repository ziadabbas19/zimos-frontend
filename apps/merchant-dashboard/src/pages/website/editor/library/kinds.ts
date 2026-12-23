import type { BlockPreset } from "../blocks";
import { isXsPreset } from "./purposes";

/** One card of the library: a section, and the other designs that do the same job. */
export interface LibraryEntry {
  preset: BlockPreset;
  /** Every design, the shown one first; one long when there is no other. */
  designs: BlockPreset[];
}

/** The template a band comes from ("24"), or null for any other preset. */
export function lookOf(preset: BlockPreset): string | null {
  return /^xs-(\d\d)-/.exec(preset.key)?.[1] ?? null;
}

/**
 * `presets` as cards: the templates' bands that share a kind and a name are one
 * card (bandNames.ts), led by the design of the template the store wears.
 * Every other preset is its own card. The library's order is kept.
 */
export function libraryEntries(presets: readonly BlockPreset[], ownLook: string | null): LibraryEntry[] {
  const entries: LibraryEntry[] = [];
  const kinds = new Map<string, LibraryEntry>();
  for (const preset of presets) {
    const kind = isXsPreset(preset) ? `${preset.elements[0]}|${preset.label}` : null;
    const known = kind === null ? undefined : kinds.get(kind);
    if (!known) {
      const entry = { preset, designs: [preset] };
      entries.push(entry);
      if (kind !== null) kinds.set(kind, entry);
    } else if (ownLook !== null && lookOf(preset) === ownLook) {
      known.preset = preset;
      known.designs.unshift(preset);
    } else {
      known.designs.push(preset);
    }
  }
  return entries;
}

/** The bands whose pictures show what the store sells; a wide ground, a customer's face or a logo is not one. */
const GOODS: ReadonlySet<string> = new Set(["xs_banners", "xs_split", "xs_story", "xs_gallery", "xs_stack", "xs_posts"]);
const LOGOS = "Brand logos";
/** A template's own sample picture (`/xs/NN/…`), its small icons apart. */
const ART = /^\/xs\/\d\d\/(?!ico-|truck|bag|support|return)[\w.-]+\.(jpe?g|png|webp)$/i;

/**
 * The preset with the store's own product pictures where the template keeps
 * samples of another shop's goods. `pictures` in order, round again when they
 * run out; with none, the preset as it is.
 */
export function withStorePictures(preset: BlockPreset, pictures: readonly string[]): BlockPreset {
  if (!isXsPreset(preset) || pictures.length === 0 || !preset.content) return preset;
  if (!GOODS.has(preset.elements[0]) || preset.label === LOGOS) return preset;
  let next = 0;
  const dress = (value: unknown): unknown => {
    if (typeof value === "string") return ART.test(value) ? pictures[next++ % pictures.length] : value;
    if (Array.isArray(value)) return value.map(dress);
    if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, dress(inner)]));
    return value;
  };
  return { ...preset, content: preset.content.map((props) => dress(props) as Record<string, unknown> | undefined) };
}
