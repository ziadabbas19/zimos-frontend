import { useState } from "react";
import { Alert, Button } from "@store-builder/ui";
import { paymentDisputesList, type PaymentDispute, type PaymentDisputeStatus } from "@store-builder/api-client";
import { IconScale, IconSearch } from "@/components/icons";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useCursorList } from "@/lib/useCursorList";
import { useErrorMessage } from "@/lib/errorMessages";
import { hasPermission } from "@/lib/permissions";
import { formatDate, formatMoney } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { pluralOf } from "@/lib/plural";
import { fmt, useT } from "@/i18n/LocaleContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { PageHeader } from "@/components/PageHeader";
import { ListSheet } from "@/components/list";
import { DataState } from "@/components/DataState";
import { DataTable, type Column } from "@/components/DataTable";
import { EmptyState } from "@/components/EmptyState";
import { LoadMore } from "@/components/LoadMore";
import { StatusBadge } from "@/components/StatusBadge";
import { ViewLink } from "@/components/ViewLink";
import { Select } from "@/components/Select";
import { ChipRow, type ChipItem } from "@/components/list";
import { EditDisputeDialog } from "./DisputeDialogs";
import { RespondBy } from "./RespondBy";
import { DISPUTE_STRINGS, STATUS_TONE, isOpen, reasonText, statusText, type DisputeStrings } from "./disputeStrings";

type Filter = "all" | "open" | PaymentDisputeStatus;
type Opened = "any" | "30" | "90" | "365";

const DAY_MS = 86400000;

/**
 * Orders → Disputes (/disputes, orders.view; STORE_FEATURES payment_disputes):
 * every chargeback the store recorded, newest opened first, narrowed by status
 * and by when it was opened. The deadline to respond is a column of its own,
 * with the days left while the dispute is open. A row opens its status, deadline
 * and note (refunds.manage); a dispute is recorded from its order's page.
 */
export function DisputesPage() {
  const t = useT(DISPUTE_STRINGS);
  const workspaceId = useWorkspaceId();
  const errorMessage = useErrorMessage();
  const { currentWorkspace } = useWorkspace();
  const canManage = hasPermission(currentWorkspace?.permissions, "refunds.manage");

  const [filter, setFilter] = useState<Filter>("all");
  const [opened, setOpened] = useState<Opened>("any");
  const list = useCursorList<PaymentDispute>(
    async (cursor) => {
      // Counted back from the moment the page is asked for, never from a render.
      const from = opened === "any" ? undefined : new Date(Date.now() - Number(opened) * DAY_MS).toISOString();
      const page = await paymentDisputesList(apiClient, workspaceId, { status: filter === "all" ? undefined : filter, from, before: cursor, limit: 50 });
      return { items: page.disputes, nextCursor: page.nextBefore };
    },
    [workspaceId, filter, opened]
  );
  const [editing, setEditing] = useState<PaymentDispute | null>(null);

  const chips: ChipItem<Filter>[] = [
    { value: "all", label: t.filterAll },
    { value: "open", label: t.filterOpen },
    { value: "needs_response", label: t.status_needs_response },
    { value: "under_review", label: t.status_under_review },
    { value: "won", label: t.status_won },
    { value: "lost", label: t.status_lost },
    { value: "accepted", label: t.status_accepted },
  ];

  const columns: Column<PaymentDispute>[] = [
    {
      key: "order",
      header: t.colOrder,
      cell: (d) => (
        <ViewLink to={`/orders/${d.orderId}`} className="font-medium text-ink" onClick={(e) => e.stopPropagation()}>
          {d.orderNumber ?? "—"}
        </ViewLink>
      ),
    },
    { key: "amount", header: t.colAmount, align: "end", cell: (d) => <span className="tabular-nums">{formatMoney(d.amount, d.currency)}</span> },
    { key: "reason", header: t.colReason, cell: (d) => reasonText(t, d.reason) },
    {
      key: "status",
      header: t.colStatus,
      cell: (d) => (
        <span className="flex flex-col items-start gap-0.5">
          <StatusBadge value={d.status} tone={STATUS_TONE[d.status]} text={statusText(t, d.status)} />
          {d.closedAt && <span className="text-[13px] text-ink-soft">{fmt(t.closedOn, { date: formatDate(d.closedAt) })}</span>}
        </span>
      ),
    },
    { key: "respondBy", header: t.colRespondBy, cell: (d) => <RespondBy dispute={d} t={t} /> },
    { key: "opened", header: t.colOpened, cell: (d) => formatDate(d.openedAt), phoneHidden: true },
    { key: "provider", header: t.colProvider, cell: (d) => providerName(d.providerCode), phoneHidden: true },
  ];

  const filtered = filter !== "all" || opened !== "any";
  const openOnes = list.items.filter(isOpen);

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title={t.title}
        description={t.description}
        detail={
          openOnes.length > 0 && filter === "all" && opened === "any" && !list.hasMore
            ? openSummary(t, openOnes)
            : undefined
        }
      />
      <DataState loading={false} error={list.error && list.items.length === 0 ? list.error : null} onRetry={list.reload}>
        {/* The stages above the card, as on every list; the card's own line keeps the period. */}
        <ChipRow className="mb-4" items={chips} value={filter} onChange={setFilter} label={t.filterLabel} />
        <ListSheet
          tools={
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink-soft">
              <span>{t.openedLabel}</span>
              <Select value={opened} onChange={(e) => setOpened(e.target.value as Opened)} className="h-11 w-auto">
                {(["any", "30", "90", "365"] as const).map((value) => (
                  <option key={value} value={value}>
                    {t[`opened_${value}`]}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          }
        >
          {list.error != null && list.items.length > 0 && (
            <Alert variant="danger" className="m-3">
              {errorMessage(list.error)}
            </Alert>
          )}
          <DataTable
            columns={columns}
            rows={list.items}
            rowKey={(d) => d.id}
            loading={list.loading}
            minWidth="48rem"
            onRowClick={canManage ? setEditing : undefined}
            empty={
              filtered ? (
                <EmptyState
                  icon={<IconSearch aria-hidden />}
                  title={t.noMatchTitle}
                  description={t.noMatchHint}
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 rounded-full px-5"
                      onClick={() => {
                        setFilter("all");
                        setOpened("any");
                      }}
                    >
                      {t.showAll}
                    </Button>
                  }
                />
              ) : (
                <EmptyState icon={<IconScale aria-hidden />} title={t.emptyTitle} description={t.emptyHint} />
              )
            }
          />
          <div className="pb-3 empty:hidden">
            <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
          </div>
        </ListSheet>
      </DataState>
      {editing && (
        <EditDisputeDialog
          dispute={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setEditing(null);
            list.setItems((rows) => rows.map((row) => (row.id === saved.id ? saved : row)));
          }}
        />
      )}
    </div>
  );
}

/** "2 open disputes, EGP 1,500": only when the whole list is on the page, so the count is the store's. */
function openSummary(t: DisputeStrings, open: PaymentDispute[]): string | undefined {
  const currency = open[0].currency;
  // Amounts in two currencies are not one sum.
  if (open.some((d) => d.currency !== currency)) return undefined;
  const total = open.reduce((sum, d) => sum + d.amount, 0);
  return fmt(pluralOf(t, "openCount", open.length), { amount: formatMoney(total, currency) });
}
