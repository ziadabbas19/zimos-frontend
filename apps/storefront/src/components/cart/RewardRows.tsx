"use client";

import type { CartRewardsQuote } from "@store-builder/api-client";
import { useTweenedNumber } from "@store-builder/ui/cart-rewards";
import { rewardsLocale } from "@/lib/cartRewards";
import { useCopy, useStore } from "@/lib/StoreContext";

/**
 * The cart rewards' rows in an order summary (the drawer, the cart page, the
 * checkout) and the "you saved" banner — all from the quote's `rewards`,
 * which the server worked out the same way it charges the order.
 */

const TEXT = {
  en: {
    reward: (label: string) => `Reward: ${label}`,
    automatic: "Automatic discount",
    rounding: "Rounded down",
    saved: (amount: string) => `You saved ${amount} on this order`,
  },
  ar: {
    reward: (label: string) => `مكافأة: ${label}`,
    automatic: "خصم تلقائي",
    rounding: "تقريب",
    saved: (amount: string) => `وفّرت ${amount} في هذا الطلب`,
  },
  fr: {
    reward: (label: string) => `Récompense : ${label}`,
    automatic: "Remise automatique",
    rounding: "Arrondi",
    saved: (amount: string) => `Vous économisez ${amount} sur cette commande`,
  },
};

/** The reward's row ("Reward: 5% off  −EGP 75"); a free-shipping reward shows in the shipping row instead. */
export function RewardDiscountRow({ rewards, currency }: { rewards: CartRewardsQuote | null; currency?: string }) {
  const { locale, money } = useStore();
  const text = useCopy(TEXT, locale);
  const amount = useTweenedNumber(rewards && rewards.applied && !rewards.applied.freeShipping ? rewards.discountAmount : 0);
  if (!rewards || !rewards.applied || rewards.applied.freeShipping || rewards.discountAmount <= 0) return null;
  return (
    <div className="flex justify-between gap-3 text-success">
      <dt className="min-w-0">{text.reward(rewards.applied.label[rewardsLocale(locale)])}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">−{money(amount, currency)}</dd>
    </div>
  );
}

/** The store's automatic discount, as the quote says the order gets it (none when the reward replaced it). */
export function AutomaticDiscountRow({ amount, currency }: { amount: number; currency?: string }) {
  const { locale, money } = useStore();
  const text = useCopy(TEXT, locale);
  const shown = useTweenedNumber(amount);
  if (amount <= 0) return null;
  return (
    <div className="flex justify-between gap-3 text-success">
      <dt>{text.automatic}</dt>
      <dd className="shrink-0 font-semibold tabular-nums">−{money(shown, currency)}</dd>
    </div>
  );
}

/** What a store that rounds its totals drops from this one (lib/roundTotal), so the rows still add up to it. */
export function RoundingRow({ amount, currency }: { amount: number; currency?: string }) {
  const { locale, money } = useStore();
  const text = useCopy(TEXT, locale);
  if (amount <= 0) return null;
  return (
    <div className="flex justify-between gap-3 text-ink-soft">
      <dt>{text.rounding}</dt>
      <dd className="shrink-0 tabular-nums">−{money(amount, currency)}</dd>
    </div>
  );
}

/**
 * "You saved EGP X on this order": compare-at prices, bundles, the reward and
 * the code; only when there is something saved. A store without rewards says
 * what its compare-at prices and bundles save (`lineSavings`, the quote's).
 */
export function SavedBanner({ rewards, lineSavings = 0, currency, className = "" }: { rewards: CartRewardsQuote | null; lineSavings?: number; currency?: string; className?: string }) {
  const { locale, money } = useStore();
  const text = useCopy(TEXT, locale);
  const target = rewards ? rewards.savedAmount : lineSavings;
  const amount = useTweenedNumber(target);
  if (target <= 0) return null;
  return (
    <p className={`flex items-center gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-sm font-semibold text-success ${className}`}>
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
        <path d="M3 12V4h8l9 9-8 8z" />
        <circle cx="7.5" cy="7.5" r="1.4" />
      </svg>
      <span className="tabular-nums">{text.saved(money(amount, currency))}</span>
    </p>
  );
}
