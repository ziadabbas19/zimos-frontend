import type { WebsiteTemplateSummary } from "@store-builder/api-client";
import type { SampleStorePreview } from "@/lib/previewBridge";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { templateLanguage } from "../templateGallery";
import { templateCatalogKey } from "./templateLook";
import { templateName } from "./templateNames";
import { xsCatalogOf, type XsCatalog } from "./xsCatalog";

/** Money as the API sends it: whole minor units. */
const minor = (value: number) => Math.max(0, Math.round(value * 100));

/** An address for a product the catalogue gives none, unlike any before it. */
function slugFor(name: string, taken: Set<string>): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "product";
  let slug = base;
  for (let n = 2; taken.has(slug); n += 1) slug = `${base}-${n}`;
  taken.add(slug);
  return slug;
}

/**
 * A template's own shop, for its preview: the demo products it was drawn for
 * (xsCatalog.ts) and its own name, so it opens looking as its picture does and
 * not hung with whatever the merchant sells (storefront lib/sampleStore.ts
 * draws it; nothing is added to the store). Null for a template that comes
 * with no products, whose preview shows the merchant's.
 */
export function sampleStoreOf(
  template: Pick<WebsiteTemplateSummary, "name" | "tags" | "rtl">,
  globalStyles: Record<string, unknown>
): SampleStorePreview | null {
  const catalog = xsCatalogOf(templateCatalogKey(globalStyles));
  return catalog ? sampleOfCatalog(catalog, brandOf(template), templateLanguage(template) === "ar") : null;
}

/** The name on the shop's sign: the console's for a template named after one (Atelier, Khatab), else what the gallery calls it. */
function brandOf(template: Pick<WebsiteTemplateSummary, "name" | "tags" | "rtl">): string {
  const own = template.name.trim().replace(/\s+عربي$/, "");
  return /^XS \d/.test(own) ? templateName(template) : own;
}

export function sampleOfCatalog(catalog: XsCatalog, name: string, ar: boolean): SampleStorePreview {
  const taken = new Set(catalog.products.flatMap((product) => (product.slug ? [product.slug] : [])));
  return {
    name,
    origin: STOREFRONT_URL,
    currency: catalog.currency ?? "EGP",
    collections: catalog.collections.map((group) => ({ name: (ar && group.nameAr) || group.name, slug: group.slug })),
    products: catalog.products.map((product) => {
      const options = (product.variants?.length ? (product.options ?? []) : []).map((option) => ({
        name: (ar && option.nameAr) || option.name,
        values: option.values.map((value, i) => (ar && option.valuesAr?.[i]) || value),
        from: option.values,
      }));
      return {
        name: (ar && product.nameAr) || product.name,
        slug: product.slug ?? slugFor(product.name, taken),
        description: (ar && product.descriptionAr) || product.description || null,
        pictures: product.images?.length ? product.images : [product.image],
        price: minor(product.price),
        compareAt: product.compareAt && product.compareAt > product.price ? minor(product.compareAt) : null,
        collections: product.collections,
        options: options.map(({ name: label, values }) => ({ name: label, values })),
        variants:
          options.length === 0
            ? []
            : (product.variants ?? []).map((variant) => ({
                optionValues: Object.fromEntries(options.map((option, i) => [option.name, option.values[Math.max(0, option.from.indexOf(variant.values[i]))]])),
                price: minor(variant.price),
                compareAt: variant.compareAt && variant.compareAt > variant.price ? minor(variant.compareAt) : null,
              })),
      };
    }),
  };
}
