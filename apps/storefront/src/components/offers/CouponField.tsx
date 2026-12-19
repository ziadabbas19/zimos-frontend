"use client";

import { useState } from "react";
import { useStore } from "@/lib/StoreContext";
import { btnSecondary, input } from "../ui";

/**
 * Where the shopper types a discount code: the checkout's summary and the
 * product page's own order form. It only holds the code; whether it applies
 * and what it takes off is the server's, shown by the form that uses it.
 */
export function CouponField({ id, code, note, onApply, onRemove }: { id: string; /** The code in use, "" for none. */ code: string; /** Said beside the code in use. */ note: string; onApply: (code: string) => void; onRemove: () => void }) {
  const { t } = useStore();
  const [typed, setTyped] = useState("");
  const apply = () => {
    const next = typed.trim();
    if (!next) return;
    setTyped("");
    onApply(next);
  };
  return (
    <>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {t.checkout.discountCode}
      </label>
      {code ? (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-primary-soft px-3 py-2">
          <p className="min-w-0 text-xs text-primary" aria-live="polite">
            {note}
          </p>
          <button type="button" onClick={onRemove} className="min-h-11 shrink-0 cursor-pointer px-2 text-xs font-medium text-ink-soft hover:text-danger">
            {t.checkout.removeCode}
          </button>
        </div>
      ) : (
        <div className="flex gap-2">
          <input
            id={id}
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            dir="ltr"
            value={typed}
            onChange={(e) => setTyped(e.target.value.toUpperCase())}
            // Enter here (a phone keyboard's Go) applies the code; it must
            // not submit the whole form and place the order.
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              e.preventDefault();
              apply();
            }}
            className={`${input} min-w-0 uppercase`}
          />
          <button type="button" onClick={apply} className={`${btnSecondary} shrink-0`}>
            {t.checkout.apply}
          </button>
        </div>
      )}
    </>
  );
}
