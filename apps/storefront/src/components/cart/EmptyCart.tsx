"use client";

import { CartGlyph } from "@/components/Icons";
import { StoreLink } from "@/components/StoreRoute";
import { btnPrimary, btnSecondary, card } from "@/components/ui";
import { useStore } from "@/lib/StoreContext";

/** An empty cart, on the cart page and on a checkout opened with nothing to buy: there, `unpaidOrder` is the order the cart became. */
export function EmptyCart({ unpaidOrder = null }: { unpaidOrder?: string | null }) {
  const { t } = useStore();
  return (
    <div className={`${card} mt-8 flex flex-col items-center px-6 py-16 text-center`}>
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
        <CartGlyph size={32} />
      </span>
      <p className="mt-4 text-lg font-semibold text-ink">{t.cart.empty}</p>
      <p className="mt-1 text-sm text-ink-soft">{t.cart.emptyHint}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {unpaidOrder && (
          <StoreLink href={`/pay/${unpaidOrder}`} className={btnPrimary}>
            {t.payment.resume}
          </StoreLink>
        )}
        <StoreLink href="/" className={btnSecondary}>
          {t.common.continueShopping}
        </StoreLink>
      </div>
    </div>
  );
}
