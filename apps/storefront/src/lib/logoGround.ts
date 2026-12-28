/**
 * Which of ZIMOS's two official exports reads on the ground it stands on
 * (public/brand/README.md): the navy wordmark on a light one, the white one on
 * a dark one. A store's footer can be any colour in light mode and in dark
 * mode alike (the template's, the merchant's brand colour, the footer's own),
 * so the ground is read from the page rather than guessed from the mode.
 */

/** The ground at which navy #0B1F66 and white words read equally well (WCAG contrast). */
const MIDWAY = 0.215;

/** A computed colour's relative luminance; null for one that can be seen through or is written in a way we don't read. */
export function groundLuminance(color: string): number | null {
  const [, kind, body] = /^([a-z]+)\((.*)\)$/i.exec(color.trim()) ?? [];
  if (!kind) return null;
  const parts = body.replace(/^srgb\s+/i, "").split(/[\s,/]+/).filter(Boolean).map((part) => (part.endsWith("%") ? parseFloat(part) / 100 : parseFloat(part)));
  if (parts.slice(0, 3).some(Number.isNaN) || parts.length < 3 || (parts[3] ?? 1) < 0.5) return null;
  // Oklab's lightness is the cube root of the luminance, near enough to tell dark from light.
  if (/^okl(ch|ab)$/i.test(kind)) return parts[0] ** 3;
  const scale = /^rgba?$/i.test(kind) ? 255 : /^color$/i.test(kind) && /^srgb\s/i.test(body) ? 1 : null;
  if (scale === null) return null;
  const [r, g, b] = parts.map((part) => part / scale).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The export for the nearest ground painted behind `el`; "auto" (the page's own mode) when none is. */
export function logoSurfaceAt(el: Element | null): "auto" | "light" | "dark" {
  for (let at = el; at; at = at.parentElement) {
    const luminance = groundLuminance(getComputedStyle(at).backgroundColor);
    if (luminance !== null) return luminance < MIDWAY ? "dark" : "light";
  }
  return "auto";
}
