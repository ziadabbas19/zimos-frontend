import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type { SupportTicketPriority, SupportTicketStatus } from "@store-builder/api-client";
import { CanLink } from "@/components/Can";
import { PageHeader } from "@/components/PageHeader";
import { P } from "@/lib/permissions";
import { DataState, EmptyBlock, ListSkeleton } from "@/components/DataState";
import { FilterChips, NativeSelect, SearchInput } from "@/components/forms";
import { Panel, Table, Td, Th } from "@/components/Panel";
import { Status, StatusBadge } from "@/components/StatusBadge";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import { formatDateTime, formatRelative } from "@/lib/format";
import { Pager } from "@/pages/BlocklistPage";
import { TICKET_PRIORITIES, priorityBadge, ticketPriorityLabel, ticketStatusLabel } from "@/lib/tickets";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    title: "Support tickets",
    description: "Merchant requests waiting on the platform team.",
    refresh: "Refresh",
    all: "All",
    priority: "Priority",
    anyPriority: "Any priority",
    search: "Search subjects",
    emptyOpen: "Nothing is waiting on the platform team.",
    emptyOther: "No tickets match.",
    subject: "Subject",
    workspace: "Workspace",
    status: "Status",
    lastMessage: "Last message",
    meta: "{category} · messages: {n} · opened by {who}",
    deletedUser: "a deleted user",
    deletedWorkspace: "Deleted workspace",
    byPlatform: "by the platform",
    byMerchant: "by the merchant",
  },
  ar: {
    title: "تذاكر الدعم",
    description: "طلبات التجار التي تنتظر فريق المنصة.",
    refresh: "تحديث",
    all: "الكل",
    priority: "الأولوية",
    anyPriority: "كل الأولويات",
    search: "ابحث في عناوين التذاكر",
    emptyOpen: "لا يوجد ما ينتظر فريق المنصة.",
    emptyOther: "لا توجد تذاكر مطابقة.",
    subject: "الموضوع",
    workspace: "المتجر",
    status: "الحالة",
    lastMessage: "آخر رسالة",
    meta: "{category} · عدد الرسائل: {n} · فتحها {who}",
    deletedUser: "مستخدم محذوف",
    deletedWorkspace: "متجر محذوف",
    byPlatform: "من المنصة",
    byMerchant: "من التاجر",
  },
} satisfies Messages;

type StatusFilter = "all" | SupportTicketStatus;

function useDebounced<T>(value: T, ms = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function TicketsPage() {
  const tx = useT(STRINGS);
  const [status, setStatus] = useState<StatusFilter>("open");
  const [priority, setPriority] = useState<"" | SupportTicketPriority>("");
  const [query, setQuery] = useState("");
  const q = useDebounced(query.trim());

  const filterKey = [status, priority, q].join("|");
  const [page, setPage] = useState({ key: filterKey, offset: 0 });
  const offset = page.key === filterKey ? page.offset : 0;

  const { data, loading, error, refresh } = useAsync(
    () =>
      adminApi.listTickets({
        status: status === "all" ? undefined : status,
        priority: priority || undefined,
        q: q || undefined,
        offset,
      }),
    [status, priority, q, offset]
  );

  const counts = data?.counts;
  const all = counts ? counts.open + counts.pending + counts.resolved + counts.closed : undefined;
  const options: Array<{ value: StatusFilter; label: string; count?: number }> = [
    { value: "open", label: ticketStatusLabel("open"), count: counts?.open },
    { value: "pending", label: ticketStatusLabel("pending"), count: counts?.pending },
    { value: "resolved", label: ticketStatusLabel("resolved"), count: counts?.resolved },
    { value: "closed", label: ticketStatusLabel("closed"), count: counts?.closed },
    { value: "all", label: tx.all, count: all },
  ];
  const tickets = data?.tickets ?? [];

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw /> {tx.refresh}
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterChips options={options} value={status} onChange={setStatus} />
        <div className="flex flex-wrap items-center gap-2">
          <NativeSelect
            aria-label={tx.priority}
            className="h-10 w-36"
            value={priority}
            onChange={(e) => setPriority(e.target.value as "" | SupportTicketPriority)}
          >
            <option value="">{tx.anyPriority}</option>
            {TICKET_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {ticketPriorityLabel(p)}
              </option>
            ))}
          </NativeSelect>
          <SearchInput value={query} onChange={setQuery} placeholder={tx.search} />
        </div>
      </div>

      <DataState skeleton={<ListSkeleton variant="table" />} loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {tickets.length === 0 ? (
          <EmptyBlock message={status === "open" ? tx.emptyOpen : tx.emptyOther} />
        ) : (
          <Panel flush>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>{tx.subject}</Th>
                  <Th>{tx.workspace}</Th>
                  <Th>{tx.status}</Th>
                  <Th>{tx.priority}</Th>
                  <Th>{tx.lastMessage}</Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((t) => (
                  <TableRow key={t.id}>
                    <Td className="max-w-96">
                      <span className="flex items-center gap-2">
                        <Link to={`/tickets/${t.id}`} className="block min-w-0 truncate font-medium text-ink hover:text-primary">
                          {t.subject}
                        </Link>
                        {(() => {
                          // Urgent and high tickets sit at the top of the queue and say so.
                          const badge = priorityBadge(t.priority);
                          return badge ? <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge> : null;
                        })()}
                      </span>
                      <span className="text-xs text-ink-soft">
                        {fmt(tx.meta, { category: t.category, n: t.messageCount ?? 0, who: t.createdBy ?? tx.deletedUser })}
                      </span>
                    </Td>
                    <Td className="text-sm">
                      <CanLink permission={P.WORKSPACES_VIEW} to={`/workspaces/${t.workspaceId}`} className="hover:text-primary">
                        {t.workspaceName ?? tx.deletedWorkspace}
                      </CanLink>
                    </Td>
                    <Td>
                      <Status value={t.status} label={ticketStatusLabel(t.status)} />
                    </Td>
                    <Td>
                      <Status value={t.priority} label={ticketPriorityLabel(t.priority)} />
                    </Td>
                    <Td className="whitespace-nowrap text-sm">
                      <span title={formatDateTime(t.lastMessageAt)}>{formatRelative(t.lastMessageAt)}</span>
                      <span className="block text-xs text-ink-soft">
                        {t.lastMessageBy === "admin" ? tx.byPlatform : tx.byMerchant}
                      </span>
                    </Td>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}
        {data && (
          <Pager total={data.total} limit={data.limit} offset={offset} onOffset={(o) => setPage({ key: filterKey, offset: o })} />
        )}
      </DataState>
    </div>
  );
}
