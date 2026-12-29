import type { Offer, Product } from "@store-builder/api-client";
import { Sheet } from "@/components/Sheet";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { OfferForm } from "../catalog/components/OfferForm";

const STRINGS = {
  en: { title: "New offer", description: "On “{product}”. It is saved with the product and can be used in any funnel." },
  ar: { title: "عرض جديد", description: "على «{product}». يُحفظ مع المنتج ويمكن استخدامه في أي مسار بيع." },
} satisfies Messages;

/**
 * The product page's own offer form, opened where a funnel needs an offer (the
 * wizard's second question, a step's details), so the merchant neither leaves
 * the funnel nor has to reload it to find the offer they just made.
 *
 * A Sheet, not the product page's Modal: the wizard, and the step's details on
 * a phone, are sheets themselves, and only a sheet can take the focus from one.
 */
export function NewOfferSheet({
  product,
  open,
  onOpenChange,
  onCreated,
}: {
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (offer: Offer) => void;
}) {
  const t = useT(STRINGS);
  return (
    <Sheet open={open} onOpenChange={onOpenChange} title={t.title} description={fmt(t.description, { product: product.name })} size="md">
      <OfferForm
        productId={product.id}
        variants={product.variants ?? []}
        onCancel={() => onOpenChange(false)}
        onDone={(offer) => {
          onOpenChange(false);
          if (offer) onCreated(offer);
        }}
      />
    </Sheet>
  );
}
