import { insightsGetOverview, type CatalogProductFilters } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { IconWarning } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { rangeWindows } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { HOME_RANGE } from "./StoreOverview";

const STRINGS = {
  en: { title: "Best sellers that are out of stock:" },
  ar: { title: "من الأكثر مبيعًا ونفد مخزونها:" },
} satisfies Messages;

/**
 * The period's best sellers that nobody can buy now: demand paid for and
 * turned away. Other sold out products wait in the catalog's stock filter.
 */
export function SoldOutSellers({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const out = useAsync(async () => {
    const filters = { status: "active", stock: "out", limit: 100 } as CatalogProductFilters;
    // The overview is StoreOverview's own first read: one request for both. The stock only for a store that has best sellers.
    const overview = await insightsGetOverview(apiClient, workspaceId, { ...rangeWindows(HOME_RANGE).current, compare: "previous", funnelId: undefined });
    const best = new Set(overview.topProducts.map((product) => product.productId));
    if (best.size === 0) return [];
    const page = await apiClient.listProducts(workspaceId, filters);
    return page.products.filter((product) => best.has(product.id));
  }, [workspaceId]);
  if (!out.data?.length) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-accent/50 bg-accent-soft px-4 py-3 text-sm text-ink", className)}>
      <IconWarning className="size-5 shrink-0 text-accent-dark" aria-hidden />
      <span className="font-medium">{t.title}</span>
      {out.data.map((product) => (
        <ViewLink
          key={product.id}
          to={`/catalog/${product.id}`}
          className="rounded font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-2"
        >
          <bdi>{product.name}</bdi>
        </ViewLink>
      ))}
    </div>
  );
}
