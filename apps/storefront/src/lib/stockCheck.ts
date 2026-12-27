"use client";

import { useState } from "react";

/**
 * Whether the order form asks for more than the store can sell, from the
 * quote's `shortVariantIds` (backend: inventory/sellable.js), so the shopper
 * hears it at the stepper and not after filling the form in.
 *
 * The API never says how many are left. The smallest quantity it refused is
 * remembered per variant: "+" stops under it, and the notice doesn't blink
 * while a newer quote is on its way.
 *
 * `quantity` is null when the shopper picks an offer or a bundle instead of a number.
 */
export function useStockCheck({
  short,
  variantIds,
  variantId,
  quantity,
}: {
  /** The quote's answer for these very lines; null while there is none. */
  short: readonly string[] | null;
  /** This product's variants: an add-on that ran out is refused, and said, on its own. */
  variantIds: readonly string[];
  variantId: string | undefined;
  quantity: number | null;
}): { tooMany: boolean; max: number | undefined } {
  const [refused, setRefused] = useState<Record<string, number>>({});
  const over = (short ?? []).some((id) => variantIds.includes(id));
  const lowest = variantId ? refused[variantId] : undefined;

  // Written while rendering, not in an effect: the notice and the stepper's limit are drawn together.
  if (over && variantId && quantity !== null && (lowest === undefined || quantity < lowest)) {
    setRefused({ ...refused, [variantId]: quantity });
  }

  if (quantity === null) return { tooMany: over, max: undefined };
  return {
    tooMany: over || (lowest !== undefined && quantity >= lowest),
    max: lowest === undefined ? undefined : Math.max(1, lowest - 1),
  };
}
