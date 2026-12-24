import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";

/**
 * The dashboard's type (packages/ui/src/fonts.css, `--font-app` in
 * packages/ui/src/theme/app.css): IBM Plex Sans for Latin and IBM Plex Sans
 * Arabic for Arabic, for every word, number and title, 400 to 700. The site
 * reads as the same product as the dashboard it signs a merchant up to.
 *
 * Both families are declared on every route (the locale is only known
 * per-request, below the root layout) and both are preloaded: an Arabic page
 * draws "ZIMOS" and its figures in the Latin one, as the dashboard does. Each
 * exposes a CSS variable; the root layout puts every `.variable` class on
 * <html> plus a `lang-*` class, and `globals.css` puts them in that order.
 */

// Latin: words, figures and "ZIMOS", on both languages' pages.
export const plexSans = IBM_Plex_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex-sans",
});

// Arabic (not a variable font: weights are explicit; the titles take 700).
export const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-plex-arabic",
});

/** Space-separated `.variable` classes for every family. */
export const fontVariables = [plexSans.variable, plexArabic.variable].join(" ");
