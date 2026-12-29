import type { Workspace } from "@store-builder/api-client";

/** The two languages a preview of the store is shown in. */
export type StoreLanguage = "ar" | "en";

const read = (value: unknown): StoreLanguage | null => {
  const base = typeof value === "string" ? value.trim().toLowerCase().split(/[-_]/)[0] : "";
  return base === "ar" || base === "en" ? base : null;
};

/**
 * The language shoppers get first: the one the merchant picked (Languages),
 * else the one the store is written in, else Arabic. As the storefront reads
 * it (lib/storeLocale storeDefaultLocale).
 */
export function storeLanguageOf(workspace: Pick<Workspace, "themeSettings" | "defaultLocale"> | null | undefined): StoreLanguage {
  const display = workspace?.themeSettings?.shopperDisplay as { locale?: unknown } | undefined;
  return read(display?.locale) ?? read(workspace?.defaultLocale) ?? "ar";
}
