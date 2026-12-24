import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@store-builder/ui";
import {
  stockLocationArchive,
  stockLocationCreate,
  stockLocationUpdate,
  stockLocationsList,
  type StockLocation,
} from "@store-builder/api-client";
import { IconArchive, IconEdit, IconMapPinned, IconPlus } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { fmt, useT } from "@/i18n/LocaleContext";
import { HelpMark } from "@/components/HelpMark";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { LocationDialog } from "./stockParts";
import { unitsText, useCanManageStock, useStockError } from "./stockHelpers";
import { STOCK_LOCATION_STRINGS } from "./stockLocationStrings";

/**
 * Products → Locations (/stock-locations, inventory.view): every place the store
 * keeps units, with how many are there. The main (default) location comes first
 * and says what it is: the remainder of each product's total, where online orders
 * take from. A location is renamed in place and archived only once it is empty.
 */
export function StockLocationsPage() {
  const t = useT(STOCK_LOCATION_STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const stockError = useStockError();
  const canManage = useCanManageStock();
  const [showArchived, setShowArchived] = useState(false);
  const list = useAsync(() => stockLocationsList(apiClient, workspaceId, { archived: showArchived }), [workspaceId, showArchived]);

  const [editing, setEditing] = useState<StockLocation | "new" | null>(null);
  const [archiving, setArchiving] = useState<StockLocation | null>(null);

  const locations = list.data?.locations ?? [];
  const others = locations.filter((l) => !l.isDefault);

  const addButton = canManage ? (
    <Button type="button" className="min-h-11 rounded-full px-5 md:min-h-9" onClick={() => setEditing("new")}>
      <IconPlus className="size-4" aria-hidden />
      {t.addLocation}
    </Button>
  ) : undefined;

  return (
    <div>
      <PageHeader
        title={t.locationsTitle}
        description={t.locationsDescription}
        detail={list.data && list.data.inTransit > 0 ? fmt(t.inTransitCount, { count: unitsText(list.data.inTransit) }) : undefined}
        actions={
          <Button asChild variant="outline" className="min-h-11 md:min-h-9">
            <Link to="/stock-transfers">{t.transfers}</Link>
          </Button>
        }
        primaryAction={addButton}
      />

      <DataState loading={list.loading && !list.data} error={list.data ? null : list.error} onRetry={() => list.refresh()}>
        <div className="space-y-3">
          <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised">
            {locations.map((location) => (
              <li key={location.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/stock-locations/${location.id}`} className="min-h-11 content-center font-semibold text-ink hover:text-primary">
                      {location.name}
                    </Link>
                    {location.isDefault && <StatusBadge value="default" tone="info" text={t.defaultBadge} />}
                    {/* What the main location's number means, for whoever asks: the number itself stays in the row. */}
                    {location.isDefault && <HelpMark>{t.defaultRule}</HelpMark>}
                    {location.archivedAt && <StatusBadge value="archived" text={t.archivedBadge} />}
                  </div>
                  {location.address && <p className="text-sm text-ink-soft">{location.address}</p>}
                </div>
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {unitsText(location.units)}
                </span>
                {canManage && !location.archivedAt && (
                  <div className="flex items-center gap-1">
                    <Button type="button" variant="ghost" className="min-h-11" onClick={() => setEditing(location)}>
                      <IconEdit className="size-4" aria-hidden />
                      {t.rename}
                    </Button>
                    {!location.isDefault && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="min-h-11"
                        disabled={location.units > 0}
                        title={location.units > 0 ? t.archiveBlocked : undefined}
                        onClick={() => setArchiving(location)}
                      >
                        <IconArchive className="size-4" aria-hidden />
                        {t.archive}
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {others.length === 0 && !showArchived && (
            <EmptyState icon={<IconMapPinned aria-hidden />} title={t.noLocations} description={t.noLocationsHint} action={addButton} />
          )}

          <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm text-ink-soft">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} className="size-4" />
            {t.showArchived}
          </label>
        </div>
      </DataState>

      {editing && (
        <LocationDialog
          open
          initial={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            if (editing === "new") await stockLocationCreate(apiClient, workspaceId, body);
            else await stockLocationUpdate(apiClient, workspaceId, editing.id, body);
            setEditing(null);
            toast.success(t.saved);
            await list.refresh({ silent: true });
          }}
        />
      )}

      <ConfirmDialog
        open={archiving !== null}
        title={fmt(t.archiveTitle, { name: archiving?.name ?? "" })}
        description={t.archiveDescription}
        confirmLabel={t.archive}
        cancelLabel={t.cancel}
        destructive
        onCancel={() => setArchiving(null)}
        onConfirm={async () => {
          if (!archiving) return;
          try {
            await stockLocationArchive(apiClient, workspaceId, archiving.id);
          } catch (err) {
            throw new Error(stockError(err));
          }
          setArchiving(null);
          toast.success(t.archived);
          await list.refresh({ silent: true });
        }}
      />
    </div>
  );
}
