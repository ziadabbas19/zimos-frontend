import { IconPackage, IconPackageX, IconPencilLine, IconSuccess } from "@/components/icons";
import { catalogProductSummary, type CatalogProductFilters } from "@store-builder/api-client";
import { KpiCard } from "@/components/KpiCard";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { formatCount } from "@/lib/analytics";
import { useAsync } from "@/lib/useAsync";

const STRINGS = {
  en: {
    products: "Products",
    onSale: "On sale",
    outOfStock: "Out of stock",
    drafts: "Drafts",
  },
  ar: {
    products: "المنتجات",
    onSale: "معروضة للبيع",
    outOfStock: "نفد مخزونها",
    drafts: "مسودات",
  },
} satisfies Messages;

/**
 * The four numbers over the product list (GET /catalog/products/summary), for
 * the search and filters in effect and across every status tab, in one
 * request. "Out of stock" counts the products on sale nobody can buy.
 */
export function ProductKpis({
  workspaceId,
  filters,
  filtersKey,
}: {
  workspaceId: string;
  /** The list's search and filters, without the tab's status. */
  filters: CatalogProductFilters;
  filtersKey: string;
}) {
  const t = useT(STRINGS);
  const summary = useAsync(() => catalogProductSummary(apiClient, workspaceId, filters), [workspaceId, filtersKey]);
  const data = summary.data;
  const loading = summary.loading && !data;
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <KpiCard loading={loading} label={t.products} value={formatCount(data?.total ?? null)} icon={<IconPackage aria-hidden />} />
      <KpiCard loading={loading} label={t.onSale} value={formatCount(data?.active ?? null)} icon={<IconSuccess aria-hidden />} tone="green" />
      <KpiCard loading={loading} label={t.outOfStock} value={formatCount(data?.outOfStock ?? null)} icon={<IconPackageX aria-hidden />} tone="red" alert={Boolean(data?.outOfStock)} />
      <KpiCard loading={loading} label={t.drafts} value={formatCount(data?.draft ?? null)} icon={<IconPencilLine aria-hidden />} tone="violet" />
    </div>
  );
}
