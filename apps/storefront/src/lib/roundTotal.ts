import type { StorefrontMeta } from "@store-builder/api-client";

const WHOLE = 100;

/**
 * What a store that rounds its totals (dashboard → Purchase form, "Round
 * totals down to a whole pound") takes off this one, in minor units; 0 for
 * every other store. The same cut the order gets when it is placed
 * (backend orders/orderRounding.js): never up, and never down to nothing.
 */
export function roundingOff(total: number, store: Pick<StorefrontMeta, "checkout"> | null | undefined): number {
  const form = (store?.checkout as { form?: { round_total?: boolean } } | null | undefined)?.form;
  return form?.round_total === true && Number.isInteger(total) && total >= WHOLE ? total % WHOLE : 0;
}
