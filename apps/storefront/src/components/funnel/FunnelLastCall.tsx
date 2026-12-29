"use client";

import { useEffect, useState } from "react";
import { parseMoney, type StorefrontProduct } from "@store-builder/api-client";
import { StickyActionBar } from "@/components/StickyActionBar";
import { btnPrimary } from "@/components/ui";
import type { LastCall } from "@/lib/funnelLastCall";
import { usePicked } from "@/lib/pagePicks";
import { useStore } from "@/lib/StoreContext";

const PAGE_BUTTONS = '[data-funnel-action="clicked_through"][data-funnel-source]';

/**
 * The way on from a page that ends with its own button (lib/funnelLastCall):
 * no "Continue" under it, and on a phone a bar with the price and that same
 * button while none of the page's own buttons is on screen. It leaves for good
 * once the last of them is reached, so it never lies over the page's end.
 */
export function FunnelLastCall({
  call,
  product,
  pending,
  error,
  onGo,
}: {
  call: LastCall;
  product: StorefrontProduct | null;
  pending: boolean;
  error: string | null;
  onGo: (sourceElementId: string) => void;
}) {
  const { t, money } = useStore();
  const [covered, setCovered] = useState(true);

  useEffect(() => {
    const buttons = [...document.querySelectorAll<HTMLElement>(PAGE_BUTTONS)];
    if (buttons.length === 0 || typeof IntersectionObserver === "undefined") return;
    const seen = new Set<Element>();
    const last = buttons[buttons.length - 1];
    let ended = false;
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
        if (entry.target === last) ended = entry.isIntersecting || entry.boundingClientRect.top < 0;
      }
      setCovered(seen.size > 0 || ended);
    });
    buttons.forEach((button) => io.observe(button));
    return () => io.disconnect();
  }, []);

  // The page's own buttons are drawn by the server: they say "one moment" by their state, like the bar's.
  useEffect(() => {
    if (!pending) return;
    const buttons = [...document.querySelectorAll<HTMLButtonElement>(PAGE_BUTTONS)];
    buttons.forEach((button) => {
      button.disabled = true;
      button.setAttribute("aria-busy", "true");
    });
    return () =>
      buttons.forEach((button) => {
        button.disabled = false;
        button.removeAttribute("aria-busy");
      });
  }, [pending]);

  const variants = product?.variants ?? [];
  const variantId = usePicked("variant", product?.id ?? "");
  const variant = variants.find((v) => v.id === variantId) ?? variants.find((v) => v.inStock) ?? variants[0];

  return (
    <>
      <div role="alert" aria-live="assertive" className="fixed inset-x-4 bottom-24 z-50 mx-auto max-w-md empty:hidden">
        {error && <p className="rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger shadow-lg">{error}</p>}
      </div>
      <StickyActionBar hidden={covered}>
        <div className="flex items-center gap-4">
          {variant && <p className="shrink-0 text-lg font-bold text-ink">{money(parseMoney(variant.priceAmount), variant.currency)}</p>}
          <button type="button" onClick={() => onGo(call.elementId)} disabled={pending} aria-busy={pending} className={`${btnPrimary} min-w-0 flex-1 text-base`}>
            {pending ? t.funnel.continuing : call.label}
          </button>
        </div>
      </StickyActionBar>
    </>
  );
}
