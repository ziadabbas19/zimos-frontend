"use client";

import { cartRewardsShipFree, storefrontQuoteExtras, storefrontQuoteRewards, storefrontShippingQuoteFor, type StorefrontQuoteExtras } from "@store-builder/api-client";
import { useEffect, useState } from "react";
import type { ApiClient, CartRewardsQuote, ComboSelection, CustomizationInput, FreeShippingProgress, MenuOptionsInput, ShippingQuote } from "@store-builder/api-client";
import { regionFor } from "./orderForm";
import { getVisitorId } from "./visitorId";
import { quotePricesShipping, shippingLineFor, type ShippingLine } from "./shippingLine";
import { quoteOptionsOf, type ShippingOptionChoice } from "./shippingChoice";

const DEBOUNCE_MS = 300;

/**
 * A line to quote: a variant (with its offer), or a whole combo (`comboId` +
 * `comboSelection`, no variant): the server prices a combo as its products at
 * the combo's price, so the weight and the free-shipping threshold are right.
 */
export interface QuoteLine {
  variantId?: string;
  offerId?: string | null;
  quantity: number;
  comboId?: string | null;
  comboSelection?: ComboSelection;
  /** Priced extras only (lib/pricedExtras): what they add counts in the subtotal and the tax. */
  options?: MenuOptionsInput;
  customizations?: CustomizationInput;
}

/** The tax the order will add. `amount` goes in the total: 0 until it is known, as with the delivery. */
export interface QuoteTax {
  line: ShippingLine;
  amount: number;
}

export type { ShippingLine };

export interface ShippingQuoteState {
  line: ShippingLine;
  /** What to add to the total: the shown price, else 0. */
  amount: number;
  /** null when the store adds no tax, or its prices include it. */
  tax?: QuoteTax | null;
  /** Progress to the store's free-shipping threshold; null when it has none. */
  freeShipping: FreeShippingProgress | null;
  /** The automatic discount, the minimum order and the bundle saving the quote reports. */
  extras: StorefrontQuoteExtras;
  /** The store's shipping options for this cart (standard first); absent or [] = no choice (shippingChoice.ts). */
  options?: ShippingOptionChoice[];
  /**
   * Cart rewards (lib/cartRewards): what the server applied to these lines and
   * what the shopper saves; null while off for the store (or CART_REWARDS_ENABLED
   * is), and while there is no answer for these lines yet.
   */
  rewards: CartRewardsQuote | null;
  /**
   * What the lines sell below their compare-at price plus bundle and combo
   * savings (the quote's `lineSavingsAmount`, every store): the cart's "you
   * saved" when the store gives no rewards. 0 until there is an answer.
   */
  lineSavings: number;
  /** The variants the lines ask too many of, from the answer for these very lines; null while there is none (lib/stockCheck). */
  shortVariantIds?: string[] | null;
  /** The last answer is for older lines or choices: the numbers on screen are about to change. */
  stale: boolean;
}

/**
 * The checkout's choices, sent with the quote: the code (the tax is charged on
 * what is left after it, and a cart reward is weighed against it) and what the
 * delivery costs. The delivery's own price does not wait for them, except in a
 * store whose reward may ship the order free.
 */
export interface QuoteChoices {
  discountCode?: string | null;
  deliveryMethod?: "delivery" | "pickup" | null;
  deliveryZoneId?: string | null;
  shippingOption?: string | null;
}

/**
 * The shipping line for a checkout form or the cart, from POST /shipping-quote
 * — the same calculation the order is charged by, so the number shown is the
 * number charged.
 *
 * The quote is asked for as soon as there are lines (with or without a
 * governorate), then again whenever the governorate or the lines change. A
 * failed quote falls back to "on confirmation" — it must never block the
 * order. `enabled: false` asks nothing (a closed cart drawer).
 */
export function useShippingQuote({
  client,
  workspaceId,
  governorate,
  country = "EG",
  regionAsked = true,
  lines,
  enabled = true,
  choices,
  funnelId,
}: {
  client: ApiClient;
  workspaceId: string;
  /** The governorate code, or the region typed outside Egypt ("" until there is one). */
  governorate: string;
  /** The order's country: the form's, which starts on the store's (lib/storeCountry). */
  country?: string;
  /** false when the store's form has no governorate field: the price without one is the order's (lib/orderForm asksRegion). */
  regionAsked?: boolean;
  lines: QuoteLine[];
  enabled?: boolean;
  choices?: QuoteChoices;
  /** Quoted for a funnel's checkout: the funnel's own shipping group applies, as it will on the order. */
  funnelId?: string;
}): ShippingQuoteState {
  const province = regionFor(country, governorate);
  const hasRegion = Boolean(province) || !regionAsked;
  const items = lines
    .filter((l) => l.quantity > 0)
    .map((l) =>
      l.comboId
        ? { comboId: l.comboId, comboSelection: l.comboSelection ?? [], quantity: l.quantity }
        : {
            variantId: l.variantId,
            ...(l.offerId ? { offerId: l.offerId } : {}),
            quantity: l.quantity,
            ...(l.options ? { options: l.options } : {}),
            ...(l.customizations ? { customizations: l.customizations } : {}),
          }
    );
  const extra = { ...(choices ? pickChoices(choices) : {}), ...(funnelId ? { funnelId } : {}) };
  // The effect keys on content, not on the fresh array each render.
  const basketKey = JSON.stringify([workspaceId, country, province, items, funnelId]);
  const requestKey = JSON.stringify([basketKey, extra]);
  const active = enabled && items.length > 0;

  const [state, setState] = useState<{ key: string; basketKey: string; quote: ShippingQuote | null; failed: boolean } | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      // For this visitor: a product A/B test's price counts, as the order will charge it.
      storefrontShippingQuoteFor(client, workspaceId, { country, governorate: province ?? null, items, ...extra }, { visitorId: getVisitorId(workspaceId) })
        .then((quote) => {
          if (!cancelled) setState({ key: requestKey, basketKey, quote, failed: false });
        })
        .catch(() => {
          if (!cancelled) setState({ key: requestKey, basketKey, quote: null, failed: true });
        });
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestKey, active]);

  const extras = storefrontQuoteExtras(active ? state?.quote : null);
  // The last rewards answer stays on screen while a newer one is on its way, so the bar never blinks out.
  const rewards = active ? storefrontQuoteRewards(state?.quote) : null;
  const stale = Boolean(state && state.key !== requestKey);
  const lineSavings = active ? Math.max(0, Number((state?.quote as { lineSavingsAmount?: unknown } | null | undefined)?.lineSavingsAmount) || 0) : 0;
  if (!active) return { line: { kind: "on_confirmation" }, amount: 0, freeShipping: null, extras, rewards: null, lineSavings: 0, stale: false };
  if (!state) return { line: hasRegion ? { kind: "calculating" } : { kind: "pick_governorate" }, amount: 0, freeShipping: null, extras, rewards: null, lineSavings: 0, stale: true };
  if (state.failed || !state.quote) {
    // A failure for an older request says nothing about this one yet.
    return { line: state.key === requestKey ? { kind: "on_confirmation" } : { kind: "calculating" }, amount: 0, freeShipping: null, extras, rewards: null, lineSavings: 0, stale };
  }

  // An answer for these very lines and address, whatever was chosen since.
  const sameBasket = state.basketKey === basketKey;
  const priced = shippingLineFor(state.quote, { hasGovernorate: hasRegion, fresh: rewards ? !stale : sameBasket });
  // A store that confirms shipping on the call has still promised it free with this reward: the order is placed so.
  const line: ShippingLine = priced.kind === "on_confirmation" && cartRewardsShipFree(rewards) ? { kind: "free" } : priced;
  // The rewards bar already says how far free shipping is when a reward gives it: one line for it, not two.
  const rewarded = (rewards?.tiers ?? []).some((tier) => tier.type === "free_shipping");
  const freeShipping = quotePricesShipping(state.quote) && !rewarded ? (state.quote.freeShipping ?? null) : null;
  // Picking an option asks again; the options stay while that answer comes, or the pick would be lost with them.
  const optionsFor = shippingLineFor(state.quote, { hasGovernorate: hasRegion, fresh: sameBasket });
  const options = optionsFor.kind === "amount" || optionsFor.kind === "free" ? quoteOptionsOf(state.quote) : [];
  const shortVariantIds = sameBasket ? (state.quote.shortVariantIds ?? []) : null;
  // Collected from the store, or priced by the area chosen: the delivery needs no governorate.
  const placeKnown = hasRegion || choices?.deliveryMethod === "pickup" || Boolean(choices?.deliveryZoneId) || state.quote.destinationRequired === false || !quotePricesShipping(state.quote);
  const tax = quoteTaxOf(state.quote, { placeKnown, fresh: !stale });
  return { line, amount: line.kind === "amount" ? line.amount : 0, tax, freeShipping, extras, options, rewards, lineSavings, shortVariantIds, stale };
}

/** The tax to add, never as a number that may be wrong: it waits for the place, and for the answer on its way. */
function quoteTaxOf(quote: ShippingQuote, { placeKnown, fresh }: { placeKnown: boolean; fresh: boolean }): QuoteTax | null {
  const amount = Math.max(0, Number(quote.tax?.amount) || 0);
  if (amount === 0) return null;
  if (!placeKnown) return { line: { kind: "pick_governorate" }, amount: 0 };
  return fresh ? { line: { kind: "amount", amount }, amount } : { line: { kind: "calculating" }, amount: 0 };
}

/** Only the choices that say something, so an empty one does not change the request. */
function pickChoices(choices: QuoteChoices): QuoteChoices {
  const out: QuoteChoices = {};
  if (choices.discountCode) out.discountCode = choices.discountCode;
  if (choices.deliveryMethod === "pickup") out.deliveryMethod = "pickup";
  if (choices.deliveryZoneId) out.deliveryZoneId = choices.deliveryZoneId;
  if (choices.shippingOption) out.shippingOption = choices.shippingOption;
  return out;
}
