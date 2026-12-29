import { Alexandria } from "next/font/google";

/**
 * The dashboard's type (packages/ui/src/fonts.css, `--font-app` in
 * packages/ui/src/theme/app.css): Alexandria for every word, number and
 * title, in both languages. The site reads as the same product as the
 * dashboard it signs a merchant up to, and as the dashboard screens it shows.
 *
 * One variable face draws Arabic and Latin together, so "ZIMOS" or a price
 * inside an Arabic line has the weight and the height of the words around it,
 * and one file per script holds every weight. Both scripts are preloaded: an
 * Arabic page always has Latin figures and names in it.
 */
export const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  display: "swap",
  variable: "--font-alexandria",
});

/** The class that declares the family on <html>; globals.css puts it to use. */
export const fontVariables = alexandria.variable;
