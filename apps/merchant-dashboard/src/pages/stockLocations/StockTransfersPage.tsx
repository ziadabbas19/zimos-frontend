import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert, Button } from "@store-builder/ui";
import { stockTransfersList, type StockTransfer, type StockTransferStatus } from "@store-builder/api-client";
import { IconPlus, IconSwap } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useCursorList } from "@/lib/useCursorList";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatDate } from "@/lib/format";
import { fmt, useT } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { LoadMore } from "@/components/LoadMore";
import { StatusBadge } from "@/components/StatusBadge";
import { ChipRow, ListSkeleton, type ChipItem } from "@/components/list";
import { units, unitsText, useCanManageStock, useStockError } from "./stockHelpers";
import { STOCK_LOCATION_STRINGS } from "./stockLocationStrings";

type Filter = "all" | StockTransferStatus;

/** When the transfer last moved: received, sent, cancelled or made. */
const lastDate = (transfer: StockTransfer) => transfer.receivedAt ?? transfer.sentAt ?? transfer.cancelledAt ?? transfer.createdAt;

/**
 * Products → Transfers (/stock-transfers, inventory.view): every transfer, newest
 * first, narrowed by status. Each row says where from and where to, and what was
 * sent, received and lost; lost units stay in view on the row.
 */
export function StockTransfersPage() {
  const t = useT(STOCK_LOCATION_STRINGS);
  const workspaceId = useWorkspaceId();
  const stockError = useStockError();
  const canManage = useCanManageStock();
  const [filter, setFilter] = useState<Filter>("all");

  const list = useCursorList<StockTransfer>(
    async (cursor) => {
      const page = await stockTransfersList(apiClient, workspaceId, { status: filter === "all" ? undefined : filter, before: cursor, limit: 50 });
      return { items: page.transfers, nextCursor: page.nextBefore };
    },
    [workspaceId, filter]
  );

  const chips: ChipItem<Filter>[] = [
    { value: "all", label: t.all },
    { value: "draft", label: t.status_draft },
    { value: "in_transit", label: t.status_in_transit },
    { value: "received", label: t.status_received },
    { value: "cancelled", label: t.status_cancelled },
  ];

  const newButton = canManage ? (
    <Button asChild className="min-h-11 rounded-full px-5 md:min-h-9">
      <Link to="/stock-transfers/new">
        <IconPlus className="size-4" aria-hidden />
        {t.newTransfer}
      </Link>
    </Button>
  ) : undefined;

  return (
    <div>
      <PageHeader
        title={t.transfersTitle}
        description={t.transfersDescription}
        actions={
          <Button asChild variant="outline" className="min-h-11 md:min-h-9">
            <Link to="/stock-locations">{t.locationsTitle}</Link>
          </Button>
        }
        primaryAction={newButton}
      />
      <DataState loading={false} error={list.error && list.items.length === 0 ? list.error : null} onRetry={list.reload}>
        <div className="flex flex-col gap-3">
          <ChipRow items={chips} value={filter} onChange={setFilter} label={t.filterLabel} />
          {list.loading ? (
            <ListSkeleton rows={4} />
          ) : list.items.length === 0 ? (
            <EmptyState
              icon={<IconSwap aria-hidden />}
              title={filter === "all" ? t.noTransfers : t.noMatch}
              description={filter === "all" ? t.noTransfersHint : undefined}
              action={filter === "all" ? newButton : undefined}
            />
          ) : (
            <>
              {list.error != null && <Alert variant="danger">{stockError(list.error)}</Alert>}
              <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised">
                {list.items.map((transfer) => (
                  <li key={transfer.id}>
                    <Link to={`/stock-transfers/${transfer.id}`} className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-paper-sunken">
                      <span className="font-semibold text-ink">{fmt(t.number, { n: transfer.number })}</span>
                      <StatusBadge value={transfer.status} text={t[`status_${transfer.status}`]} />
                      <span className="min-w-0 flex-1 text-sm text-ink">{fmt(t.route, { from: transfer.from.name, to: transfer.to.name })}</span>
                      <span className="text-sm text-ink-soft tabular-nums">
                        {t.sent} {units(transfer.units.sent)}
                        {transfer.status === "received" && (
                          <>
                            {" · "}
                            {t.received} {units(transfer.units.received)}
                          </>
                        )}
                      </span>
                      {transfer.units.lost > 0 && (
                        <span className="text-sm font-semibold text-danger tabular-nums">{fmt(t.lostCount, { count: unitsText(transfer.units.lost) })}</span>
                      )}
                      <span className="text-xs text-ink-soft">{formatDate(lastDate(transfer))}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
        </div>
      </DataState>
    </div>
  );
}
