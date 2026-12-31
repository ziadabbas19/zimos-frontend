import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Alert } from "@store-builder/ui";
import { stockLocationSetQuantity, stockLocationStock, stockLocationsList, type StockLocationLine } from "@store-builder/api-client";
import { IconBoxes, IconPackagePlus } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { fmt, useT } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { TABLE_HEAD } from "@/components/tableHead";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { Section } from "@/components/Section";
import { StatusBadge } from "@/components/StatusBadge";
import { ListToolbar } from "@/components/list";
import { useToast } from "@/components/Toast";
import { QuantityEditor } from "./stockParts";
import { lineName, units, unitsText, useCanManageStock, useStockError } from "./stockHelpers";
import { STOCK_LOCATION_STRINGS } from "./stockLocationStrings";

/** The most lines one read of a location answers with. */
const READ_LIMIT = 200;

/**
 * What the main location can give for a search, each line with what the other
 * location holds of it already. That is asked with the same words, page after
 * page: setting a quantity replaces what is there, so it has to be known.
 */
async function placeable(workspaceId: string, defaultId: string, locationId: string, q: string) {
  const { items } = await stockLocationStock(apiClient, workspaceId, defaultId, { q, limit: 20 });
  const lines = items.filter((i) => i.free > 0);
  const here = new Map<string, number>();
  for (let offset = 0; lines.some((i) => !here.has(i.variantId)); offset += READ_LIMIT) {
    const page = await stockLocationStock(apiClient, workspaceId, locationId, { q, limit: READ_LIMIT, offset });
    for (const i of page.items) here.set(i.variantId, i.quantity);
    if (page.items.length < READ_LIMIT) break;
  }
  return lines.map((line) => ({ line, here: here.get(line.variantId) ?? 0 }));
}

/** The field never waits; the request runs once typing pauses. */
function useSettled(value: string, ms = 350): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value.trim()), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/**
 * One location's stock (/stock-locations/:locationId, inventory.view). At another
 * location each line's units can be set; the difference moves from or to the main
 * location, out of its free part only (what open orders hold stays). "Place units
 * here" picks from the main location, with what is here already. The main location is
 * read only: it is the remainder of each product's total.
 */
export function StockLocationPage() {
  const t = useT(STOCK_LOCATION_STRINGS);
  const { locationId = "" } = useParams();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const stockError = useStockError();
  const canManage = useCanManageStock();
  const [draft, setDraft] = useState("");
  const q = useSettled(draft);
  const stock = useAsync(() => stockLocationStock(apiClient, workspaceId, locationId, { q: q || undefined, limit: 200 }), [workspaceId, locationId, q]);

  const location = stock.data?.location ?? null;
  const editable = canManage && location !== null && !location.isDefault && !location.archivedAt;

  // What the main location holds, to place here: asked only where units can be placed.
  const [placeDraft, setPlaceDraft] = useState("");
  const placeQ = useSettled(placeDraft);
  const locations = useAsync(() => (editable ? stockLocationsList(apiClient, workspaceId) : Promise.resolve(null)), [workspaceId, editable]);
  const defaultId = locations.data?.locations.find((l) => l.isDefault)?.id ?? null;
  const candidates = useAsync(
    () => (defaultId && placeQ ? placeable(workspaceId, defaultId, locationId, placeQ) : Promise.resolve(null)),
    [workspaceId, defaultId, locationId, placeQ]
  );
  const toPlace = candidates.data ?? [];

  const [error, setError] = useState<string | null>(null);
  async function setQuantity(line: StockLocationLine, quantity: number) {
    setError(null);
    try {
      const move = await stockLocationSetQuantity(apiClient, workspaceId, locationId, line.variantId, quantity);
      toast.success(fmt(t.moved, { count: unitsText(move.defaultQuantity) }));
      await stock.refresh({ silent: true });
      if (placeQ) await candidates.refresh({ silent: true });
    } catch (err) {
      setError(stockError(err));
      throw err;
    }
  }

  return (
    <div>
      <PageHeader
        title={location?.name ?? t.locationStock}
        description={location?.isDefault ? t.defaultRule : undefined}
        titleBadge={location?.isDefault ? <StatusBadge value="default" tone="info" text={t.defaultBadge} /> : undefined}
        detail={location?.address ?? undefined}
        back={{ to: "/stock-locations", label: t.back }}
      />

      {/* A search or a filter that could not be read says so, over no rows: the ones on screen answer another question. */}
      <DataState loading={stock.loading && !stock.data} error={stock.error} onRetry={() => stock.refresh()}>
        <div className="space-y-4">
          {/* Where to change it stays in view: the numbers below can't be edited here. */}
          {location?.isDefault && <p className="rounded-[0.5rem] bg-paper-sunken px-4 py-3 text-sm text-ink">{t.defaultReadOnly}</p>}
          {location && !location.isDefault && !canManage && <p className="text-sm text-ink-soft">{t.noManage}</p>}
          {error && (
            <Alert variant="danger" role="alert">
              {error}
            </Alert>
          )}

          <Section title={t.locationStock} icon={IconBoxes} tone="teal" detail={location ? unitsText(location.units) : undefined} flush>
            <div className="p-4 pb-2">
              <ListToolbar search={{ value: draft, onChange: setDraft, placeholder: t.searchStock, label: t.searchStock }} />
            </div>
            {(stock.data?.items ?? []).length === 0 ? (
              <EmptyState icon={<IconBoxes aria-hidden />} title={t.nothingHere} description={location?.isDefault ? undefined : t.nothingHereHint} />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={TABLE_HEAD}>
                      <th scope="col" className="px-4 text-start">
                        {t.product}
                      </th>
                      <th scope="col" className="px-4 text-end">
                        {t.quantity}
                      </th>
                      {location?.isDefault && (
                        <th scope="col" className="px-4 text-end" title={t.freeHint}>
                          {t.free}
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(stock.data?.items ?? []).map((line) => (
                      <tr key={line.variantId}>
                        <td className="px-4 py-2 text-ink">{lineName(line)}</td>
                        <td className="px-4 py-2 text-end tabular-nums">
                          {editable ? (
                            <QuantityEditor
                              key={line.quantity}
                              label={fmt(t.setQuantity, { name: lineName(line) })}
                              value={line.quantity}
                              onSave={(n) => setQuantity(line, n)}
                            />
                          ) : (
                            units(line.quantity)
                          )}
                        </td>
                        {location?.isDefault && <td className="px-4 py-2 text-end tabular-nums">{units(line.free)}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {editable && (
            <Section title={t.placeUnits} icon={IconPackagePlus} tone="green" description={t.placeHint}>
              <ListToolbar search={{ value: placeDraft, onChange: setPlaceDraft, placeholder: t.searchStock, label: t.placeUnits }} />
              {toPlace.length > 0 && (
                <ul className="mt-3 divide-y divide-line">
                  {toPlace.map(({ line, here }) => (
                    <li key={line.variantId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 text-ink">{lineName(line)}</span>
                      <span className="text-ink-soft tabular-nums">
                        {t.free}: {units(line.free)}
                      </span>
                      <span className="text-ink-soft tabular-nums">
                        {t.quantity}: {units(here)}
                      </span>
                      <QuantityEditor key={here} label={fmt(t.setQuantity, { name: lineName(line) })} value={here} onSave={(n) => setQuantity(line, n)} />
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}
        </div>
      </DataState>
    </div>
  );
}
