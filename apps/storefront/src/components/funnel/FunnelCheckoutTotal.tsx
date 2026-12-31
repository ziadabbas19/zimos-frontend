"use client";

import type { ApiClient, StorefrontCouponPreview } from "@store-builder/api-client";
import { useStore } from "@/lib/StoreContext";
import type { OrderBumpOffer } from "@/lib/commerce";
import { asksRegion, type OrderFormValues } from "@/lib/orderForm";
import { roundingOff } from "@/lib/roundTotal";
import { useShippingQuote, type QuoteLine } from "@/lib/useShippingQuote";
import { RoundingRow } from "@/components/cart/RewardRows";
import { ShippingFee, TaxRow } from "@/components/checkout/ShippingFee";
import { DiscountRows, discountOff } from "@/components/offers/CouponBits";

/**
 * What the shopper will pay for the order they are about to place in a funnel:
 * the product, the add-on they ticked, the discount, the shipping and the
 * total. Priced by the quote the order itself is charged by, with the funnel's
 * own shipping group, so the number here is the number collected at the door.
 * No "add more for free shipping" line: a funnel sells one thing, with nowhere to add more.
 */
export function FunnelCheckoutTotal({
  client,
  workspaceId,
  funnelId,
  values,
  lines,
  productName,
  unit,
  bump,
  coupon,
  currency,
}: {
  client: ApiClient;
  workspaceId: string;
  funnelId: string;
  values: OrderFormValues;
  lines: QuoteLine[];
  productName: string;
  /** The product line's price, minor units. */
  unit: number;
  /** The ticked add-on, or null. */
  bump: OrderBumpOffer | null;
  coupon: StorefrontCouponPreview | null;
  currency?: string;
}) {
  const { t, money, store } = useStore();
  const quote = useShippingQuote({
    client,
    workspaceId,
    funnelId,
    governorate: values.governorate,
    country: values.country,
    regionAsked: asksRegion(store?.checkout),
    lines,
    // Sent for the tax, which is charged on what is left after the code and on this delivery.
    choices: {
      discountCode: coupon?.valid ? coupon.code : null,
      deliveryMethod: values.deliveryMethod === "pickup" ? "pickup" : null,
      deliveryZoneId: values.deliveryZoneId || null,
    },
  });

  // The same three ways the store's own checkout prices a delivery: collected
  // from the store, the chosen area's fee, or the governorate's.
  const pickingUp = Boolean(store?.delivery?.pickup) && values.deliveryMethod === "pickup";
  const zone = pickingUp ? null : (store?.delivery?.zones?.find((z) => z.id === values.deliveryZoneId) ?? null);
  const codeShipsFree = Boolean(coupon?.valid && coupon.type === "free_shipping");
  const priced = zone ? (quote.freeShipping?.qualified ? 0 : zone.feeAmount) : quote.amount;
  const known = pickingUp || zone !== null || quote.line.kind === "amount" || quote.line.kind === "free";
  const shipping = pickingUp || (codeShipsFree && known) ? 0 : priced;
  const line = !known ? quote.line : shipping > 0 ? { kind: "amount" as const, amount: shipping } : { kind: "free" as const };

  const off = codeShipsFree ? 0 : discountOff(quote.extras, coupon);
  const exact = unit + (bump?.priceAmount ?? 0) + shipping + (quote.tax?.amount ?? 0) - off;
  const rounding = roundingOff(exact, store);

  return (
    <dl className="mt-5 space-y-1.5 rounded-xl bg-paper px-4 py-3 text-sm" data-funnel-total="">
      <div className="flex justify-between gap-3">
        <dt className="text-ink-soft">{productName}</dt>
        <dd className="shrink-0 text-ink">{money(unit, currency)}</dd>
      </div>
      {bump && (
        <div className="flex justify-between gap-3">
          <dt className="text-ink-soft">{bump.name}</dt>
          <dd className="shrink-0 text-ink">{money(bump.priceAmount, currency)}</dd>
        </div>
      )}
      <DiscountRows extras={quote.extras} coupon={coupon} currency={currency} />
      <div className="flex justify-between gap-3">
        <dt className="shrink-0 text-ink-soft">{t.checkout.shippingFee}</dt>
        {/* A sentence until the fee is known: it takes a second line on a phone. */}
        <dd className="min-w-0 text-end text-ink">
          <ShippingFee line={line} currency={currency} />
        </dd>
      </div>
      <TaxRow tax={quote.tax} currency={currency} />
      <RoundingRow amount={rounding} currency={currency} />
      <div className="flex justify-between gap-3 border-t border-line pt-2 text-base font-bold text-ink">
        <dt>{t.form.total}</dt>
        <dd className="shrink-0">{money(exact - rounding, currency)}</dd>
      </div>
    </dl>
  );
}
