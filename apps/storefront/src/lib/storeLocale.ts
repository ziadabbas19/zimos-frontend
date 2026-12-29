import { cookies } from "next/headers";
import { storefrontDesignMeta, storefrontGeneralMeta, type StorefrontMeta } from "@store-builder/api-client";
import { postedLocale } from "./editorView";
import { DEFAULT_LOCALE, LOCALE_COOKIE, parseLocale, type Locale } from "./i18n";
import "./i18nFrWords";
import { readShopperDisplay } from "./shopperDisplay";

/**
 * The store's own default language: the one the merchant picked for shoppers
 * (Languages → `themeSettings.shopperDisplay.locale`, lib/shopperDisplay),
 * else the API's `defaultLocale` (the language the store is written in,
 * Arabic), else themeSettings' older `defaultLocale` / `locale`, else Arabic.
 */
export function storeDefaultLocale(store: Pick<StorefrontMeta, "themeSettings"> | null): Locale {
  const meta = store as (Pick<StorefrontMeta, "themeSettings"> & { defaultLocale?: unknown }) | null;
  return (
    readShopperDisplay(meta?.themeSettings).locale ??
    parseLocale(meta?.defaultLocale) ??
    parseLocale(meta?.themeSettings?.defaultLocale) ??
    parseLocale(meta?.themeSettings?.locale) ??
    DEFAULT_LOCALE
  );
}

/** Server-only: the shopper's explicit choice (cookie) wins over the store default; the dashboard's preview names its own. */
export async function getStoreLocale(store: Pick<StorefrontMeta, "themeSettings"> | null): Promise<Locale> {
  const posted = await postedLocale();
  if (posted) return posted;
  const jar = await cookies();
  return parseLocale(jar.get(LOCALE_COOKIE)?.value) ?? storeDefaultLocale(store);
}

/**
 * The number shoppers reach the store on: one kept in themeSettings by an older
 * store, else the store phone (Site settings → Contact and social links; null
 * while the merchant hides the store's details), else the WhatsApp button's.
 */
export function storePhone(store: StorefrontMeta): string | null {
  const ts = store.themeSettings ?? {};
  for (const key of ["whatsapp", "whatsappNumber", "phone", "contactPhone", "supportPhone"]) {
    const v = ts[key];
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return storefrontDesignMeta(store).storeInfo?.phone?.trim() || storefrontGeneralMeta(store).floatingWhatsapp?.phone || null;
}

/** The number to write to on WhatsApp: the WhatsApp button's own, else the store's. */
export function storeWhatsapp(store: StorefrontMeta): string | null {
  return storefrontGeneralMeta(store).floatingWhatsapp?.phone ?? storePhone(store);
}
