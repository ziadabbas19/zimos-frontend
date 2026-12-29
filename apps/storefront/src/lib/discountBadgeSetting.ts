/**
 * How a reduced price is announced, one way on every page of the store
 * (dashboard → Site settings → General), saved in themeSettings:
 *
 *   discountBadge = { style: "percent" | "amount", min: 0–50 }
 *
 * "percent" says "Save 24%", "amount" "Save EGP 120". `min` is the least
 * percent worth announcing: under it there is no badge, and the old price
 * still stands beside the new. A store that chose neither keeps each page's
 * own badge.
 */
export interface DiscountBadge {
  style: "percent" | "amount" | null;
  min: number;
}

const MOST = 50;
export const EACH_PAGE_ITS_OWN: DiscountBadge = { style: null, min: 0 };

export function readDiscountBadge(raw: unknown): DiscountBadge {
  const saved = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const min = typeof saved.min === "number" && Number.isFinite(saved.min) ? Math.min(MOST, Math.max(0, Math.round(saved.min))) : 0;
  return { style: saved.style === "percent" || saved.style === "amount" ? saved.style : null, min };
}
