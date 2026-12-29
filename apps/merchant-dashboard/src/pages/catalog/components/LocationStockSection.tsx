import { Link } from "react-router-dom";
import { ZLoader } from "@store-builder/ui";
import { stockLocationsForProduct } from "@store-builder/api-client";
import { IconLock, IconMapPinned } from "@/components/icons";
import { TABLE_HEAD } from "@/components/tableHead";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { isPermissionError } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatOptions } from "@/lib/format";
import { formatCount } from "@/lib/analytics";
import { useT } from "@/i18n/LocaleContext";
import { STOCK_LOCATION_STRINGS } from "@/pages/stockLocations/stockLocationStrings";
import { ProductPageCard } from "./ProductPageCard";

/**
 * "Stock by location" on a product (STOCK_LOCATIONS_ENABLED): each variant's total
 * split over the store's locations, the main location's remainder and what is on
 * its way. Read only; a location's own page sets its units. `stockKey` changes
 * when the variants' stock does, so the split is read again after an edit; `order` is the product's own order of its
 * variants, so the rows read as the Variants table above does.
 */
export function LocationStockSection({ productId, stockKey, order }: { productId: string; stockKey: string; order: readonly string[] }) {
  const t = useT(STOCK_LOCATION_STRINGS);
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const split = useAsync(() => stockLocationsForProduct(apiClient, workspaceId, productId), [workspaceId, productId, stockKey]);
  const data = split.data;
  const placeOf = (id: string) => {
    const at = order.indexOf(id);
    return at < 0 ? order.length : at;
  };
  const rows = [...(data?.variants ?? [])].sort((a, b) => placeOf(a.variantId) - placeOf(b.variantId));
  const anyInTransit = (data?.variants ?? []).some((v) => v.inTransit > 0);
  const onlyDefault = (data?.locations ?? []).every((l) => l.isDefault);

  return (
    <ProductPageCard title={t.productTitle} description={t.productDescription} icon={IconMapPinned}>
      {split.loading && !data ? (
        <div className="flex min-h-11 items-center">
          <ZLoader label={t.productTitle} />
        </div>
      ) : !data ? (
        <p className="flex items-center gap-2 text-sm text-ink-soft">
          {isPermissionError(split.error) && <IconLock className="size-4 shrink-0" aria-hidden />}
          {errorMessage(split.error)}
        </p>
      ) : (
        <div className="space-y-2">
          {onlyDefault && <p className="text-sm text-ink-soft">{t.noOtherLocations}</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={TABLE_HEAD}>
                  <th scope="col" className="pe-3 text-start">
                    {t.product}
                  </th>
                  {data.locations.map((l) => (
                    <th key={l.id} scope="col" className="px-3 text-end">
                      <Link to={`/stock-locations/${l.id}`} className="hover:text-primary">
                        {l.name}
                      </Link>
                      {l.isDefault && <span className="block text-xs font-normal">{t.defaultBadge}</span>}
                    </th>
                  ))}
                  {anyInTransit && (
                    <th scope="col" className="px-3 text-end">
                      {t.inTransit}
                    </th>
                  )}
                  <th scope="col" className="ps-3 text-end">
                    {t.total}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((v) => (
                  <tr key={v.variantId}>
                    <td className="py-2 pe-3 text-ink">{formatOptions(v.optionValues) || v.sku || "—"}</td>
                    {data.locations.map((l) => {
                      const n = v.quantities[l.id] ?? 0;
                      return (
                        // A main location below zero means the total fell under what is placed elsewhere: shown, not hidden.
                        <td key={l.id} className={`px-3 py-2 text-end tabular-nums ${n < 0 ? "font-semibold text-danger" : ""}`}>
                          {formatCount(n)}
                          {l.isDefault && v.reservedStock > 0 && (
                            <span className="block text-xs text-ink-soft">
                              {t.held}: {formatCount(v.reservedStock)}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    {anyInTransit && <td className="px-3 py-2 text-end tabular-nums">{formatCount(v.inTransit)}</td>}
                    <td className="ps-3 py-2 text-end font-semibold tabular-nums">{formatCount(v.stockOnHand)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </ProductPageCard>
  );
}
