import type { ColorMode } from "./storeColorMode";
import { readHeaderShell } from "./storeShell";
import { xsShellOf } from "./xsShell";

/**
 * Who decides whether a store's pages are light or dark on <html> (the `.dark`
 * class the root layout's script sets from the shopper's device before it can
 * know which store this is):
 *
 *   device   a store on its own header that shows the light/dark switch: the
 *            shopper's pick, else their device, as always
 *   store    every other store. One that wears an imported template is drawn
 *            from its own wrapper (`data-color-mode`, lib/storeColorMode), and
 *            a `.dark` on <html> would mix the dark accent into its light page;
 *            one whose merchant hid the switch is light, since its shoppers
 *            would have no way back.
 */
export function pageColorModeSource(themeSettings: unknown): "device" | "store" {
  const settings = themeSettings as Record<string, unknown> | null;
  if (xsShellOf(settings)) return "store";
  return readHeaderShell(settings).showTheme ? "device" : "store";
}

/**
 * Takes the device's `.dark` off <html> while the page is still being parsed,
 * before the first paint. `mode` is the store's own, for what the browser draws
 * itself (scrollbars, form controls). Empty for a store that follows the
 * device. The editor's preview puts its own mode on after this one
 * (brandTheme.ts previewBootScript).
 */
export function pageColorModeScript(themeSettings: unknown, mode: ColorMode): string {
  if (pageColorModeSource(themeSettings) === "device") return "";
  return `(function(){try{var e=document.documentElement;e.classList.remove("dark");e.style.colorScheme=${JSON.stringify(mode)}}catch(_){}})();`;
}
