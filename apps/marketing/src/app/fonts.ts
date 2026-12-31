import { Alexandria } from "next/font/google";

/**
 * Alexandria for every word, number and title, in both languages (the owner,
 * 2026-12-31).
 *
 * One variable face draws Arabic and Latin together, so "ZIMOS" or a price
 * inside an Arabic line has the weight and the height of the words around it,
 * and one file per script holds every weight: two files where there were
 * eight. Neither is preloaded: the first words show in the device's own font
 * while they come, sooner than they would behind them on a slow line, and
 * home.css keeps the room they take so nothing under them moves.
 */
export const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  display: "swap",
  preload: false,
  variable: "--font-alexandria",
});

/** The class that declares the family on <html>; globals.css puts it to use. */
export const fontVariables = alexandria.variable;
