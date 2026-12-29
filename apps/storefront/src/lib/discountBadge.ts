"use client";

import { useDictionary, useStore } from "./StoreContext";
import { formatPrice, pickText, type Locale } from "./i18n";
import { EACH_PAGE_ITS_OWN } from "./discountBadgeSetting";
import { discountPercent } from "./product";

const SAVE = {
  en: (what: string) => `Save ${what}`,
  ar: (what: string) => `وفّر ${what}`,
};

/**
 * The store's badge for a product going from `compareAt` to `price`:
 * `own(percent)` is the page's words when the store chose none. Null when
 * nothing is saved, or less than the store announces.
 */
export function useDiscountBadge(locale: Locale, currency: string) {
  const { store } = useStore();
  const t = useDictionary(locale);
  const { style, min } = store?.discountBadge ?? EACH_PAGE_ITS_OWN;
  const format = store?.currencyFormat ?? null;
  return (price: number | undefined, compareAt: number | null, own: (percent: number) => string): string | null => {
    if (price === undefined || !compareAt) return null;
    const percent = discountPercent(price, compareAt);
    if (!percent || percent < min) return null;
    if (style === "amount") return pickText(SAVE, locale)(formatPrice(compareAt - price, currency, locale, format));
    if (style === "percent") return t.common.save(percent);
    return own(percent);
  };
}
