import type { WebsiteTemplateSummary } from "@store-builder/api-client";
import { normalizeSearch } from "../templateGallery";

/**
 * What the gallery calls each of Zimos's own templates. The console keeps them
 * under their file numbers («XS 05» and its Arabic copy «XS 05 عربي»), which
 * pair the two languages and find the template's files; a merchant choosing one
 * reads what it is drawn to sell. The names are English in every language of
 * the dashboard, Arabic included, and one design has one (the owner,
 * 2026-12-29).
 */
const NAMES: Readonly<Record<string, string>> = {
  "XS 01": "Womenswear",
  "XS 01 B": "Menswear",
  "XS 01 C": "Runway",
  "XS 02": "Furniture",
  "XS 03": "Modern Boutique",
  "XS 04": "Fashion Mall",
  "XS 05": "Gentleman",
  "XS 06": "Evening Dresses",
  "XS 07": "Grocery",
  "XS 08": "Sneakers",
  "XS 09": "Pillows & Bedding",
  "XS 10": "Winter Fashion",
  "XS 11": "Spring Fashion",
  "XS 12": "Gadgets",
  "XS 13": "Smartwatch",
  "XS 14": "Casual Wear",
  "XS 15": "Electronics",
  "XS 16": "Sportswear",
  "XS 17": "Fresh Fruit",
  "XS 18": "Burger House",
  "XS 19": "Coffee Shop",
  "XS 20": "Grill House",
  "XS 21": "Fine Dining",
  "XS 22": "Software",
  Atelier: "Clothing Atelier",
  Cradle: "Mother & Baby",
  Naré: "Nightwear",
  Khatab: "Kitchen & Bath",
};

type Named = Pick<WebsiteTemplateSummary, "name" | "tags">;

/** The template's name; one that is not ours (ours are tagged `xs`) keeps the console's. */
export function templateName(template: Named): string {
  const key = template.name.trim().replace(/\s+عربي$/, "");
  return template.tags?.includes("xs") && Object.hasOwn(NAMES, key) ? NAMES[key] : template.name;
}

/** Whether a search (already folded by normalizeSearch) finds the template by its name, or by the console's. */
export function templateNamed(template: Named, needle: string): boolean {
  return [templateName(template), template.name].some((name) => normalizeSearch(name).includes(needle));
}
