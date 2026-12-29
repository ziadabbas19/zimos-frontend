import type { StorefrontProduct } from "@store-builder/api-client";
import { colourOf } from "./railGarment";

/**
 * What a template's product card may carry beside its picture, name and price.
 * Each is the merchant's to switch on (Store look → Template look), saved with
 * the look's other choices in `themeSettings.xsTokens`:
 *
 *   cardButton   "Add to cart" on the card, or "Choose options" for a product with some
 *   cardSaving   "You save 120 EGP" under a reduced price
 *   cardColours  a dot for each colour the product comes in
 *   cardStars    its stars, once it has a counted review
 *   card         "button": on the store's own pages (all products, search,
 *                similar products) the card a "Savings offers" band draws — a
 *                frame, a soft badge, the price in the brand's colour and a wide
 *                button — so those pages match a home page built from it
 *   cardView     the words on that card's button or label there, in place of
 *                "Quick View"; "{option}" is the product's first option
 *   cardAlign    "center": the card's words and price in the middle
 *   badgePlace   "under": the discount badge under the picture, not on it
 *
 * A store that chose none keeps the card its template drew.
 */
export interface CardExtras {
  button: boolean;
  saving: boolean;
  colours: boolean;
  stars: boolean;
  framed: boolean;
  /** "" for the store's own words. */
  view: string;
  centred: boolean;
  badgeUnder: boolean;
}

/** The longest a card's button may say (the editor's field stops there too). */
const MAX_VIEW = 40;

/** The look whose card a framed one is (app/xs-look-24.css), in the store's own colours and faces (app/xs-store.css). */
export const FRAMED_CARD_LOOK = "24";

/** The card as its template drew it. */
export const PLAIN_CARD: CardExtras = { button: false, saving: false, colours: false, stars: false, framed: false, view: "", centred: false, badgeUnder: false };

export function readCardExtras(raw: unknown): CardExtras {
  const saved = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  return { button: saved.cardButton === true, saving: saved.cardSaving === true, colours: saved.cardColours === true, stars: saved.cardStars === true, framed: saved.card === "button", view: typeof saved.cardView === "string" ? saved.cardView.trim().slice(0, MAX_VIEW) : "", centred: saved.cardAlign === "center", badgeUnder: saved.badgePlace === "under" };
}

const COLOUR_OPTION = /colou?r|لون/i;

/**
 * The colours a product still sells in, in the merchant's order: the swatch
 * picked for each, else a name we can paint. One with neither has no shade:
 * the card counts it ("+1") and draws no dot for it.
 */
export function cardColours(product: Pick<StorefrontProduct, "variants"> & { options?: unknown }): Array<{ name: string; hex: string | null }> {
  const key = product.variants.flatMap((variant) => Object.keys(variant.optionValues ?? {})).find((name) => COLOUR_OPTION.test(name));
  if (!key) return [];
  const display = (Array.isArray(product.options) ? product.options : []).find((option) => option && typeof option === "object" && (option as { name?: unknown }).name === key) as
    | { values?: unknown; swatches?: Record<string, unknown> }
    | undefined;
  const sold = new Set(product.variants.filter((variant) => variant.inStock).map((variant) => variant.optionValues?.[key]).filter(Boolean) as string[]);
  const order = Array.isArray(display?.values) ? display.values.filter((value): value is string => typeof value === "string") : [];
  return [...new Set([...order, ...sold])]
    .filter((name) => sold.has(name))
    .map((name) => {
      const swatch = display?.swatches?.[name];
      return { name, hex: typeof swatch === "string" && /^#[0-9a-f]{6}$/i.test(swatch) ? swatch : colourOf(name) };
    });
}
