"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { lostOrdersRecover } from "@store-builder/api-client";
import { StoreLink, useStoreBasePath } from "@/components/StoreRoute";
import { btnPrimary, card, container, skeleton } from "@/components/ui";
import { createStorefrontApiClient } from "@/lib/apiClient";
import { useCart } from "@/lib/CartProvider";
import { linesToBringBack } from "@/lib/recoveredLines";
import { saveRecoveryPrefill } from "@/lib/recoveryPrefill";
import { useCopy } from "@/lib/StoreContext";
import { storeHref } from "@/lib/storeHref";
import { StoreLoader } from "@/components/StoreLoader";

const COPY = {
  en: {
    loading: "Bringing your order back…",
    goneTitle: "This link is no longer active",
    goneBody: "The order may already be placed, or the link has expired. You can still browse the store.",
    toStore: "Go to the store",
    missingTitle: "Some of your order couldn't come back",
    missingBody: "A product may have sold out or changed since. The rest is in your cart.",
    nothingBody: "The products may have sold out or changed since. You can still browse the store.",
    toCheckout: "Continue to checkout",
  },
  ar: {
    loading: "جارٍ استعادة طلبك…",
    goneTitle: "هذا الرابط لم يعد يعمل",
    goneBody: "ربما تم تسجيل الطلب بالفعل، أو انتهت صلاحية الرابط. يمكنك تصفح المتجر كالمعتاد.",
    toStore: "الذهاب إلى المتجر",
    missingTitle: "تعذّرت استعادة جزء من طلبك",
    missingBody: "ربما نفد أحد المنتجات أو تغيّر منذ ذلك الحين. بقية الطلب في سلتك.",
    nothingBody: "ربما نفدت المنتجات أو تغيّرت منذ ذلك الحين. يمكنك تصفح المتجر كالمعتاد.",
    toCheckout: "المتابعة لإتمام الطلب",
  },
  fr: {
    loading: "Nous retrouvons votre commande…",
    goneTitle: "Ce lien n'est plus actif",
    goneBody: "La commande est peut-être déjà passée, ou le lien a expiré. Vous pouvez toujours parcourir la boutique.",
    toStore: "Aller à la boutique",
    missingTitle: "Une partie de votre commande n'a pas pu être retrouvée",
    missingBody: "Un produit est peut-être épuisé ou a changé depuis. Le reste est dans votre panier.",
    nothingBody: "Les produits sont peut-être épuisés ou ont changé depuis. Vous pouvez toujours parcourir la boutique.",
    toCheckout: "Continuer vers la commande",
  },
};

/**
 * A recovery link: puts the lost order's products back in the cart, hands the
 * form what the shopper had typed, and opens the checkout — with the
 * automation's coupon when the link carries one (SPEC §6.4).
 */
export default function RecoveryPage() {
  const { workspaceId, token } = useParams<{ workspaceId: string; token: string }>();
  const router = useRouter();
  const basePath = useStoreBasePath();
  const { cart, isLoading, addItem } = useCart();
  const t = useCopy(COPY);
  const [failed, setFailed] = useState(false);
  // Some lines were refused: said before going on, with the way to the checkout while the cart holds anything.
  const [missing, setMissing] = useState<{ checkout: string | null } | null>(null);
  const started = useRef(false);

  useEffect(() => {
    // The cart that is still there comes first: what it holds is not added again.
    if (isLoading || started.current) return;
    started.current = true;
    (async () => {
      try {
        const recovery = await lostOrdersRecover(createStorefrontApiClient(), workspaceId, token);
        const lines = linesToBringBack(recovery.items, cart?.items ?? []);
        let refused = 0;
        for (const item of lines) {
          // A product that is gone or sold out is skipped; the rest still come back.
          await (item.comboId
            ? addItem({ comboId: item.comboId, comboSelection: item.comboSelection ?? [] }, undefined, item.quantity)
            : addItem(item.variantId, item.offerId ?? undefined, item.quantity, item.customizations, item.options)
          ).catch(() => {
            refused += 1;
          });
        }
        saveRecoveryPrefill(workspaceId, recovery);
        // The automation's coupon rides on the link (?coupon=); it wins over a code the shopper had typed.
        const code = new URLSearchParams(window.location.search).get("coupon")?.trim() || recovery.couponCode;
        const coupon = code ? `?coupon=${encodeURIComponent(code)}` : "";
        if (refused > 0) {
          const empty = refused === recovery.items.length && !cart?.items.length;
          setMissing({ checkout: empty ? null : `/checkout${coupon}` });
          return;
        }
        router.replace(storeHref(basePath, `/checkout${coupon}`));
      } catch {
        setFailed(true);
      }
    })();
  }, [workspaceId, token, basePath, isLoading, cart, addItem, router]);

  return (
    <div className={`${container} py-16`}>
      <div className={`${card} mx-auto max-w-md p-6 text-center`}>
        {failed ? (
          <>
            <h1 className="font-display text-xl font-bold text-ink">{t.goneTitle}</h1>
            <p className="mt-2 text-sm text-ink-soft">{t.goneBody}</p>
            <StoreLink href="/" className={`${btnPrimary} mt-6`}>
              {t.toStore}
            </StoreLink>
          </>
        ) : missing ? (
          <div role="status">
            <h1 className="font-display text-xl font-bold text-ink">{t.missingTitle}</h1>
            <p className="mt-2 text-sm text-ink-soft">{missing.checkout ? t.missingBody : t.nothingBody}</p>
            <StoreLink href={missing.checkout ?? "/"} className={`${btnPrimary} mt-6`}>
              {missing.checkout ? t.toCheckout : t.toStore}
            </StoreLink>
          </div>
        ) : (
          <div aria-busy="true">
            <StoreLoader label={t.loading} className="mx-auto" />
            <span className={`${skeleton} mx-auto mt-4 block h-3 w-40`} />
          </div>
        )}
      </div>
    </div>
  );
}
