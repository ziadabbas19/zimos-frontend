"use client";

import { useDiscountBadge } from "@/lib/discountBadge";
import type { Locale } from "@/lib/i18n";

/** The discount pill on a tile drawn by the server: the band's own words ("-24%"), or the store's own way of saying it (lib/discountBadge). */
export function SaleBadge({
  price,
  compareAt,
  currency,
  locale,
  own,
  className = "zs-badge",
}: {
  /** The band's own words for it; "-24%" without. */
  own?: string;
  className?: string;
  price: number | undefined; compareAt: number | null; currency: string; locale: Locale }) {
  const badge = useDiscountBadge(locale, currency)(price, compareAt, (percent) => own ?? `-${percent}%`);
  return badge ? <span className={className}>{badge}</span> : null;
}
