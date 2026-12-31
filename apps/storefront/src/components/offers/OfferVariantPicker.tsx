"use client";

import { useEffect, useId, useState } from "react";
import type { StorefrontProduct, StorefrontVariant } from "@store-builder/api-client";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { useCopy, useStore } from "@/lib/StoreContext";
import { variantLabel } from "@/lib/product";
import { input, label as labelClass } from "../ui";

const TEXT = {
  ar: { choose: "اختر أحد الخيارات", soldOut: "نفدت الكمية" },
  en: { choose: "Choose an option", soldOut: "out of stock" },
  fr: { choose: "Choisissez une option", soldOut: "en rupture de stock" },
} as const;

/**
 * The option the shopper takes a one-click offer in (SPEC §9.5: "product +
 * variant (chosen by the customer)") — the funnel's upsell / downsell and the
 * store's thank-you offer. Shown only for an offer of one line whose product
 * has more than one variant; the server takes the choice for such an offer
 * only (offers/offerVariantChoice.js). Starts on the offer's own variant.
 */
export function OfferVariantPicker({
  product,
  value,
  onChange,
  disabled,
}: {
  product: StorefrontProduct | null | undefined;
  value: string;
  onChange: (variantId: string) => void;
  disabled?: boolean;
}) {
  const { locale } = useStore();
  const text = useCopy(TEXT, locale);
  const id = useId();
  const variants = (product?.variants ?? []).filter((v) => variantLabel(v));
  if (variants.length < 2) return null;
  return (
    <div className="mx-auto mt-4 max-w-xs text-start">
      <label htmlFor={id} className={labelClass}>
        {text.choose}
      </label>
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className={`${input} cursor-pointer`}>
        {variants.map((v: StorefrontVariant) => (
          <option key={v.id} value={v.id} disabled={!v.inStock}>
            {variantLabel(v)}
            {!v.inStock ? ` — ${text.soldOut}` : ""}
          </option>
        ))}
      </select>
    </div>
  );
}

/** A product by its slug or id, for the thank-you offer's picker; null until it answers or when it fails. */
export function useOfferProduct(workspaceId: string, idOrSlug: string | null | undefined): StorefrontProduct | null {
  return useOfferProductRead(workspaceId, idOrSlug).product;
}

/** The same, saying when the answer (or its failure) is in: a funnel's offer keeps the photo's place until then. */
export function useOfferProductRead(workspaceId: string, idOrSlug: string | null | undefined): { product: StorefrontProduct | null; loaded: boolean } {
  const [read, setRead] = useState<{ key: string; product: StorefrontProduct | null } | null>(null);
  useEffect(() => {
    if (!idOrSlug) return;
    let cancelled = false;
    createStorefrontApiClient()
      .getStorefrontProduct(workspaceId, idOrSlug)
      .then((p) => {
        if (!cancelled) setRead({ key: idOrSlug, product: p as StorefrontProduct });
      })
      .catch(() => {
        // No picker: the offer's own variant.
        if (!cancelled) setRead({ key: idOrSlug, product: null });
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, idOrSlug]);
  const known = read !== null && read.key === idOrSlug;
  return { product: known ? read.product : null, loaded: known };
}
