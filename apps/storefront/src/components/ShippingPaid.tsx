"use client";

import { useStore } from "@/lib/StoreContext";

/**
 * What an order's "Shipping" row says once it is placed, in the words the
 * checkout used (checkout/ShippingFee): a price, "Free", or, for an order the
 * store had no price for and has not confirmed yet, that the call settles it.
 * A bare zero told that shopper the delivery was free.
 */
export function ShippingPaid({ amount, pending, currency }: { amount: number | string; pending?: boolean; currency?: string }) {
  const { t, money } = useStore();
  if (Number(amount) > 0) return <>{money(amount, currency)}</>;
  return <>{pending ? t.checkout.shippingOnConfirmation : t.checkout.shippingFree}</>;
}
