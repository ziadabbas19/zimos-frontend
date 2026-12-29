/**
 * The "Template look" of a store that wears an imported template: one place
 * for what every band, the header and the footer share — the heading face,
 * the text face, the buttons' corners, the size of the words and the space
 * between sections. The colour is the store's brand colour (Store look →
 * Brand colour, lib/xsShell xsOwnAccent), which already reaches every band.
 *
 *   themeSettings.xsTokens = {
 *     display: "playfair",  sans: "poppins",   faces from FACES
 *     radius:  0–40,                           the buttons' corners, px
 *     scale:   85–125,                         the words, % of the template's
 *     space:   50–150,                         the space above and below each section, %
 *     readable: true,                           the template's too-light text colours darkened
 *                                               just enough for 4.5:1 (lib/xsReadable.ts)
 *     ground:   "#rrggbb",                      the page behind every section and every shop page
 *     cardLine: "#rrggbb",                      the line round a product card
 *     badge:    "#rrggbb",                      the discount badge
 *     price:    "#rrggbb",                      the price on a product card
 *     badgeRadius: 0–40,                        the discount badge's corners, px
 *     cardFit:  "cover",                        a card's picture fills its frame, where the template leaves a margin round it
 *     button:   "#rrggbb",                      the sections' own buttons (a slide's, a card's, the contact form's, a video's cart)
 *     cardButton, cardSaving, cardColours, cardStars: true   what a product card also shows (lib/xsCard.ts)
 *     card: "button", cardView: "…"             the card on the store's own pages, and its button's words (lib/xsCard.ts)
 *     cardAlign: "center", badgePlace: "under"   where the card's words and its discount badge stand (lib/xsCard.ts)
 *   }
 *
 * The small colours follow the brand colour until they are given one of
 * their own; the page colour is for light mode, dark mode keeps its night.
 *
 * Anything left out is the template's own. The values are written as the
 * look's own custom properties (xsTokenCss), at the specificity of the look's
 * token block — after it, so they win over it — and under a band's own look
 * (components/page-renderer/xs/own.tsx), which still wins over them.
 */

export interface XsFace {
  label: string;
  /** The Latin face, then its Arabic partner (app/xs-fonts.css). */
  stack: string;
  /** A look whose stylesheet carries both faces' @font-face rules: linked beside the store's own. */
  via: string;
}

/** Curated pairs, each the Latin face of one of the templates with the Arabic face it was paired with. */
export const FACES: Record<string, XsFace> = {
  poppins: { label: "Poppins · تجوّل", stack: '"XS01 Sans", "XS01 Sans Fallback", "XS01 Sans Fallback Android", "XS Ar Tajawal", sans-serif', via: "01" },
  playfair: { label: "Playfair Display · المسيري", stack: '"XS01 Display", "XS01 Display Fallback", "XS01 Display Fallback Android", "XS Ar El Messiri", serif', via: "01" },
  inter: { label: "Inter · IBM Plex Arabic", stack: '"Inter", "XS Ar IBM Plex Sans Arabic", sans-serif', via: "02" },
  jost: { label: "Jost · تجوّل", stack: '"Jost", "XS Ar Tajawal", sans-serif', via: "03" },
  marcellus: { label: "Marcellus · أميري", stack: '"Marcellus", "XS Ar Amiri", serif', via: "03" },
  montserrat: { label: "Montserrat · القاهرة", stack: '"Montserrat", "XS Ar Cairo", sans-serif', via: "04" },
  nunito: { label: "Nunito Sans · المراعي", stack: '"Nunito Sans", "XS Ar Almarai", sans-serif', via: "05" },
  opensans: { label: "Open Sans · القاهرة", stack: '"Open Sans", "XS Ar Cairo", sans-serif', via: "07" },
  raleway: { label: "Raleway · ريدكس", stack: '"Raleway", "XS Ar Readex Pro", sans-serif', via: "07" },
  roboto: { label: "Roboto · IBM Plex Arabic", stack: '"Roboto", "XS Ar IBM Plex Sans Arabic", sans-serif', via: "08" },
  rubik: { label: "Rubik · ريدكس", stack: '"Rubik", "XS Ar Readex Pro", sans-serif', via: "09" },
  lato: { label: "Lato · المراعي", stack: '"Lato", "XS Ar Almarai", sans-serif', via: "11" },
  syne: { label: "Syne · ريم كوفي", stack: '"Syne", "XS Ar Reem Kufi", sans-serif', via: "11" },
  cookie: { label: "Cookie · رقعة", stack: '"Cookie", "XS Ar Aref Ruqaa", serif', via: "18" },
  lalezar: { label: "Nunito Sans · لاله‌زار", stack: '"Nunito Sans", "XS Ar Lalezar", sans-serif', via: "20" },
};

import { onColor } from "./brandTheme";
import { XS_READABLE } from "./xsReadable";

export interface XsTokens {
  readable?: boolean;
  display?: string;
  sans?: string;
  radius?: number;
  scale?: number;
  space?: number;
  ground?: string;
  cardLine?: string;
  badge?: string;
  price?: string;
  badgeRadius?: number;
  cardFit?: "cover";
  button?: string;
}

const COLOURS = ["ground", "cardLine", "badge", "price", "button"] as const;
const HEX = /^#[0-9a-f]{6}$/i;

const objectOf = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;

function within(value: unknown, least: number, most: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= least && value <= most ? Math.round(value) : undefined;
}

/** The saved tokens, each checked; empty when nothing was chosen. */
export function readXsTokens(raw: unknown): XsTokens {
  const saved = objectOf(raw);
  if (!saved) return {};
  const face = (value: unknown) => (typeof value === "string" && Object.hasOwn(FACES, value) ? value : undefined);
  const out: XsTokens = {};
  const display = face(saved.display);
  const sans = face(saved.sans);
  const radius = within(saved.radius, 0, 40);
  const scale = within(saved.scale, 85, 125);
  const space = within(saved.space, 50, 150);
  if (display) out.display = display;
  if (sans) out.sans = sans;
  if (radius !== undefined) out.radius = radius;
  if (scale !== undefined && scale !== 100) out.scale = scale;
  if (space !== undefined && space !== 100) out.space = space;
  const badgeRadius = within(saved.badgeRadius, 0, 40);
  if (badgeRadius !== undefined) out.badgeRadius = badgeRadius;
  if (saved.cardFit === "cover") out.cardFit = "cover";
  if (saved.readable === true) out.readable = true;
  for (const key of COLOURS) {
    const value = saved[key];
    if (typeof value === "string" && HEX.test(value)) out[key] = value.toLowerCase();
  }
  return out;
}

/** The looks whose stylesheets carry the chosen faces. */
export function xsTokenLooks(tokens: XsTokens): string[] {
  return [...new Set([tokens.display, tokens.sans].flatMap((key) => (key ? [FACES[key].via] : [])))];
}

/** The buttons and fields a band rounds (the same list as a band's own corners, own.tsx). */
const CORNERED = '.xs-btn,.xs-slider__button,.xs-contact__submit,.xs-products__more-btn,.xs-products__buy>*,button[type="submit"],input:not([type="checkbox"]):not([type="radio"])';
/** The words: the outermost of each kind, so nothing is enlarged twice. */
const WORDS = "h1,h2,h3,h4,h5,h6,p,li,blockquote,dt,dd";

/** The looks whose picture grounds and hairlines are shades of their page: they follow the page's new colour. */
const SHADED_FROM_GROUND = new Set(["23"]);

/** 0 for black to 1 for white (WCAG's relative luminance). */
function lightness(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The page's colour and what stands on it: a card is a step lighter than the page, never darker (a white page has no lighter). */
function groundVars(ground: string, look: string | undefined): string[] {
  const vars = [`--xs-ground:${ground}`];
  if (lightness(ground) < 0.9) vars.push(`--xs-raised:color-mix(in oklab,${ground} ${lightness(ground) < 0.18 ? 92 : 35}%,#fff)`);
  else vars.push("--xs-raised:initial");
  if (look && SHADED_FROM_GROUND.has(look)) vars.push(`--xs-tint:color-mix(in oklab,${ground} 94%,var(--xs-ink))`, `--xs-line:color-mix(in oklab,${ground} 87%,var(--xs-ink))`);
  return vars;
}

/** The store's tokens as CSS for the look it wears, or "" when it keeps every one of the template's. */
export function xsTokenCss(tokens: XsTokens, look?: string): string {
  const vars: string[] = [];
  if (tokens.readable && look) for (const [name, shade] of Object.entries(XS_READABLE[look] ?? {})) vars.push(`${name}:${shade}`);
  if (tokens.display) vars.push(`--xs-display:${FACES[tokens.display].stack}`);
  if (tokens.sans) vars.push(`--xs-sans:${FACES[tokens.sans].stack}`);
  if (tokens.radius !== undefined) vars.push(`--xs-btn-radius:${tokens.radius}px`);
  if (tokens.space !== undefined) vars.push(`--xs-space:${tokens.space / 100}`);
  // The wrapper (the store's own pages read the look's tokens there) and every band, header and footer:
  // at the look's own specificity, after it.
  const at = ".brand-theme[data-xs-shell],:where(.brand-theme[data-xs-shell]) [data-xs-look]";
  let css = vars.length > 0 ? `${at}{${vars.join(";")}}` : "";
  // A look that sets a face on an element rather than through its token reads the token here.
  if (tokens.sans) css += `:where(.brand-theme[data-xs-shell]) [data-xs-look]{font-family:var(--xs-sans)}`;
  if (tokens.display) css += `:where(.brand-theme[data-xs-shell]) [data-xs-look] :is(h1,h2){font-family:var(--xs-display)}`;
  if (tokens.radius !== undefined) css += `:where(.brand-theme[data-xs-shell]) [data-xs-look] :is(${CORNERED}){border-radius:${tokens.radius}px!important}`;
  if (tokens.ground) {
    css += `.brand-theme[data-xs-shell]:not([data-color-mode="dark"]),:where(.brand-theme[data-xs-shell]:not([data-color-mode="dark"])) [data-xs-look]{${groundVars(tokens.ground, look).join(";")}}`;
  }
  // A look paints these three each in its own way, some as plain colours: they are set where they show. A band
  // given an accent of its own keeps it.
  const bands = ":where(.brand-theme[data-xs-shell]) [data-xs-look]:not(.xs-own[data-own-accent] > *)";
  if (tokens.cardLine) css += `${bands} .xs-products__card{--xs-card-pad:12px;border:1px solid ${tokens.cardLine}!important}`;
  if (tokens.badge) css += `${bands} .xs-products__badge{border-color:${tokens.badge}!important;background:${tokens.badge}!important;color:${onColor(tokens.badge)}!important}`;
  if (tokens.badgeRadius !== undefined) css += `${bands} .xs-products__badge{border-radius:${tokens.badgeRadius}px!important}`;
  // The old price keeps its own quieter shade.
  if (tokens.price) css += `${bands} .xs-products__price{color:${tokens.price}!important}`;
  if (tokens.cardFit) css += `${bands} .xs-products__img{padding:0!important;object-fit:cover!important}`;
  if (tokens.button) {
    css += `${bands} :is(.xs-btn:not([data-tone="outline"]),.xs-slider__button,.xs-contact__submit,.xs-reels__cart,.xs-products__more-btn,.xs-products__buy>*,.xs-products[data-xs-look="24"] .xs-products__view){border-color:${tokens.button}!important;background:${tokens.button}!important;color:${onColor(tokens.button)}!important}`;
  }
  if (tokens.scale !== undefined) {
    css += `:where(.brand-theme[data-xs-shell]) [data-xs-look] :is(${WORDS}):not(:is(${WORDS}) *){zoom:${tokens.scale / 100}}`;
  }
  return css;
}
