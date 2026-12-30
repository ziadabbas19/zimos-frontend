import type { WebsiteTemplateSummary } from "@store-builder/api-client";
import { ARABIC_TWIN_SUFFIX, templateLanguage } from "../templateGallery";

/** The templates the console names in a word, by the number their files go by (templates/xs/xsTemplates.ts). */
const NAMED: Readonly<Record<string, string>> = { Atelier: "23", Naré: "25", Khatab: "26" };

/**
 * The picture of one of Zimos's own templates, kept with the dashboard: the
 * top of its home page as the storefront draws it with its own products, on a
 * computer (`wide`) or on a phone. The gallery showed each template by
 * rendering a whole store in its card, two at a time, so the last of a
 * screenful came many seconds after the first; pictures come together, and
 * the render is left to the template's sheet.
 *
 * Found by the template's name, as its Arabic copy is (templateTwins): the
 * list the gallery reads says nothing else about which design it is. Null for
 * any other template, whose card is still rendered. A template whose look
 * changes needs its picture taken again (public/stores/templates); one the
 * console gives a thumbnail of its own is shown by that instead.
 */
export function templatePicture(template: Pick<WebsiteTemplateSummary, "name" | "tags" | "rtl">, wide: boolean): string | null {
  if (!template.tags?.includes("xs")) return null;
  const name = template.name.trim().replace(ARABIC_TWIN_SUFFIX, "");
  const number = NAMED[name] ?? /^XS (\d\d(?: [BC])?)$/.exec(name)?.[1].replace(" ", "").toLowerCase();
  if (!number) return null;
  return `/stores/templates/xs-${number}${templateLanguage(template) === "ar" ? "-ar" : ""}-${wide ? "desk" : "phone"}.webp`;
}
