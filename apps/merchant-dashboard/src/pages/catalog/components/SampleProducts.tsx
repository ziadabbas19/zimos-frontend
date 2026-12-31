import { useState } from "react";
import { Button } from "@store-builder/ui";
import { catalogRemoveSamples, catalogUpdateProduct, isSampleProduct, type CatalogProduct } from "@store-builder/api-client";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { HelpMark } from "@/components/HelpMark";
import { useToast } from "@/components/Toast";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { useErrorMessage } from "@/lib/errorMessages";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { ProductFlag } from "../list/ProductFlag";

const STRINGS = {
  en: {
    flag: "Sample",
    flagHint: "Shoppers see it, but nobody can order it",
    title: "Your store opened with sample products",
    help: "Shoppers see them, but nobody can order them. Give one your own name or photo and it becomes a product you sell.",
    remove: "Delete the samples",
    removeTitle: "Delete the sample products?",
    removeBody: "Every sample still in your store is deleted for good, with the collections that held only samples. Your own products stay.",
    removed: "The samples are deleted",
    removedSome: "The samples are deleted, except {n} used in a funnel or an order",
    one: "This is a sample product",
    oneHelp: "Shoppers see it, but nobody can order it. Change its name or photo and it goes on sale by itself, or press the button to sell it as it is.",
    sell: "Start selling it",
    selling: "Saving…",
    sold: "The product is on sale",
  },
  ar: {
    flag: "تجريبي",
    flagHint: "يراه الزوار، ولا يمكن لأحد طلبه",
    title: "بدأ متجرك بمنتجات تجريبية",
    help: "يراها الزوار ولا يمكن لأحد طلبها. ضع اسمك أو صورتك على أي منها ليصبح منتجًا تبيعه.",
    remove: "حذف المنتجات التجريبية",
    removeTitle: "حذف المنتجات التجريبية؟",
    removeBody: "تُحذف نهائيًا كل المنتجات التجريبية الباقية في متجرك، ومعها المجموعات التي لا تضم غيرها. منتجاتك أنت تبقى كما هي.",
    removed: "حُذفت المنتجات التجريبية",
    removedSome: "حُذفت المنتجات التجريبية، ما عدا {n} مستخدمة في مسار بيع أو طلب",
    one: "هذا منتج تجريبي",
    oneHelp: "يراه الزوار ولا يمكن لأحد طلبه. غيّر اسمه أو صورته فيُعرض للبيع تلقائيًا، أو اضغط الزر لبيعه كما هو.",
    sell: "ابدأ بيعه",
    selling: "جارٍ الحفظ…",
    sold: "المنتج معروض للبيع الآن",
  },
} satisfies Messages;

const CARD = "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-[var(--radius-card)] border border-primary/25 bg-primary-soft px-4 py-3";

/** Beside a product the store opened with, until the merchant makes it theirs. */
export function SampleBadge({ product, className }: { product: unknown; className?: string }) {
  const t = useT(STRINGS);
  if (!isSampleProduct(product)) return null;
  return (
    <ProductFlag tone="info" title={t.flagHint} className={className}>
      {t.flag}
    </ProductFlag>
  );
}

/** Over the product list while it shows a sample: what they are, and one press that removes them all. */
export function SampleProductsNotice({ products, onRemoved }: { products: readonly unknown[]; onRemoved: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const [asking, setAsking] = useState(false);
  if (!asking && !products.some(isSampleProduct)) return null;
  return (
    <div className={`${CARD} mb-4`} data-slot="sample-products">
      <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium text-ink">
        {t.title}
        <HelpMark>{t.help}</HelpMark>
      </span>
      <Button size="sm" variant="outline" onClick={() => setAsking(true)}>
        {t.remove}
      </Button>
      <ConfirmDialog
        open={asking}
        title={t.removeTitle}
        description={t.removeBody}
        confirmLabel={t.remove}
        destructive
        onCancel={() => setAsking(false)}
        onConfirm={async () => {
          const { kept } = await catalogRemoveSamples(apiClient, workspaceId);
          toast.success(kept > 0 ? fmt(t.removedSome, { n: kept }) : t.removed);
          setAsking(false);
          onRemoved();
        }}
      />
    </div>
  );
}

/** At the top of a sample's own page: it is not for sale yet, and how it gets there. */
export function SampleProductCard({ product, onChanged }: { product: CatalogProduct; onChanged: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState(false);
  if (!isSampleProduct(product)) return null;

  async function sell() {
    setBusy(true);
    try {
      await catalogUpdateProduct(apiClient, workspaceId, product.id, { pageSettings: { ...product.pageSettings, sample: false } });
      toast.success(t.sold);
      onChanged();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={CARD} role="status">
      <span className="flex min-w-0 flex-1 items-center gap-1.5 text-sm font-medium text-ink">
        {t.one}
        <HelpMark>{t.oneHelp}</HelpMark>
      </span>
      <Button size="sm" onClick={sell} disabled={busy}>
        {busy ? t.selling : t.sell}
      </Button>
    </div>
  );
}
