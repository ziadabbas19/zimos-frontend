import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type { AdminAuditEntry, AdminAuditLogPage } from "@store-builder/api-client";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock, ListSkeleton } from "@/components/DataState";
import { DetailRow, Drawer } from "@/components/Drawer";
import { NativeSelect } from "@/components/forms";
import { JsonBlock, Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { humanize } from "@/components/StatusBadge";
import { useAsync } from "@/lib/useAsync";
import * as adminApi from "@/lib/adminApi";
import { formatDateTime, formatNumber, formatRelative } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    last24h: "Last 24 hours",
    last7d: "Last 7 days",
    last30d: "Last 30 days",
    allTime: "All time",
    unknown: "Unknown",
    title: "Audit log",
    description: "Every administrative action, with before and after state.",
    refresh: "Refresh",
    actor: "Actor",
    allActors: "All actors",
    action: "Action",
    allActions: "All actions",
    entityType: "Entity type",
    allEntities: "All entities",
    workspace: "Workspace",
    allStores: "All workspaces",
    periodLabel: "Time period",
    noMatch: "No entries match these filters.",
    empty: "No audit entries recorded in this period.",
    time: "Time",
    entity: "Entity",
    ip: "IP",
    showing: "Showing {shown} of {loaded}",
    inTotal: " loaded, {total} match in total",
    loadMore: "Load more",
    newest: "This view holds the newest {loaded}. Narrow the time period or add a filter to reach the other {rest}.",
    entityId: "Entity ID",
    ipAddress: "IP address",
    agent: "User agent",
    entryId: "Entry ID",
    before: "Before",
    after: "After",
  },
  ar: {
    last24h: "آخر 24 ساعة",
    last7d: "آخر 7 أيام",
    last30d: "آخر 30 يومًا",
    allTime: "كل الأوقات",
    unknown: "غير معروف",
    title: "سجل التدقيق",
    description: "كل إجراء إداري، مع الحالة قبله وبعده.",
    refresh: "تحديث",
    actor: "المنفّذ",
    allActors: "كل المنفّذين",
    action: "الإجراء",
    allActions: "كل الإجراءات",
    entityType: "نوع العنصر",
    allEntities: "كل العناصر",
    workspace: "المتجر",
    allStores: "كل المتاجر",
    periodLabel: "الفترة الزمنية",
    noMatch: "لا توجد سجلات تطابق هذه التصفية.",
    empty: "لا توجد سجلات في هذه الفترة.",
    time: "الوقت",
    entity: "العنصر",
    ip: "IP",
    showing: "يظهر {shown} من {loaded}",
    inTotal: " محمّلة، والمطابق كله {total}",
    loadMore: "عرض المزيد",
    newest: "يعرض هذا أحدث {loaded}. قلّل الفترة الزمنية أو أضف تصفية للوصول إلى الباقي وعدده {rest}.",
    entityId: "معرّف العنصر",
    ipAddress: "عنوان IP",
    agent: "المتصفح والجهاز",
    entryId: "معرّف السجل",
    before: "قبل",
    after: "بعد",
  },
} satisfies Messages;

/** Rows revealed per "Load more" click, within the fetched window. */
const PAGE = 25;

/** Sentinel for the narrowed query while no filter is active — never rendered. */
const NO_QUERY: AdminAuditLogPage = { rows: [], total: null };

const PERIODS: Array<{ value: string; label: "last24h" | "last7d" | "last30d" | "allTime"; hours: number | null }> = [
  { value: "24h", label: "last24h", hours: 24 },
  { value: "7d", label: "last7d", hours: 24 * 7 },
  { value: "30d", label: "last30d", hours: 24 * 30 },
  { value: "all", label: "allTime", hours: null },
];

interface Option {
  value: string;
  label: string;
}

/** Distinct `key` values across the window, as options, sorted by label. */
function optionsFrom(
  rows: AdminAuditEntry[],
  id: (r: AdminAuditEntry) => string | null,
  label: (r: AdminAuditEntry) => string
): Option[] {
  const seen = new Map<string, string>();
  for (const r of rows) {
    const value = id(r);
    if (value && !seen.has(value)) seen.set(value, label(r));
  }
  return [...seen].map(([value, l]) => ({ value, label: l })).sort((a, b) => a.label.localeCompare(b.label));
}

export function AuditLogPage() {
  const tx = useT(STRINGS);
  const [period, setPeriod] = useState("30d");
  const [actorUserId, setActorUserId] = useState("");
  const [action, setAction] = useState("all");
  const [entityType, setEntityType] = useState("all");
  // A store page links here with ?workspaceId=… (ignored unless it is a UUID,
  // which is all the endpoint accepts).
  const [params] = useSearchParams();
  const [workspaceId, setWorkspaceId] = useState(() => {
    const id = params.get("workspaceId") ?? "";
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : "";
  });
  const [reveal, setReveal] = useState(PAGE);
  const [selected, setSelected] = useState<AdminAuditEntry | null>(null);

  const from = useMemo(() => {
    const hours = PERIODS.find((p) => p.value === period)?.hours ?? null;
    return hours === null ? undefined : new Date(Date.now() - hours * 3_600_000).toISOString();
  }, [period]);

  const narrowed =
    action !== "all" || entityType !== "all" || actorUserId !== "" || workspaceId !== "";

  // Two windows, deliberately. `base` is the period alone, and is the only
  // thing the filter dropdowns are built from — building them from the
  // filtered rows instead would collapse each list to the single value just
  // chosen, so picking an action would make every other action unselectable.
  const base = useAsync(() => adminApi.listAuditLog({ from }), [from]);

  // The filtered window. Every filter is applied by the endpoint, so these
  // rows need no narrowing here. Skipped entirely while nothing is filtered:
  // the query would be identical to `base` and would spend a second request —
  // and a rate-limit budget — fetching bytes already in hand.
  const scoped = useAsync(
    () =>
      narrowed
        ? adminApi.listAuditLog({
            from,
            action: action === "all" ? undefined : action,
            entityType: entityType === "all" ? undefined : entityType,
            actorUserId: actorUserId || undefined,
            workspaceId: workspaceId || undefined,
          })
        : Promise.resolve(NO_QUERY),
    [from, action, entityType, actorUserId, workspaceId]
  );

  const source = narrowed ? scoped : base;
  const rows = source.data?.rows ?? [];
  const total = source.data?.total ?? null;
  const loading = base.loading || (narrowed && scoped.loading);
  const error = (narrowed ? scoped.error : null) ?? base.error;

  const facetRows = useMemo(() => base.data?.rows ?? [], [base.data]);
  const actions = useMemo(
    () => [...new Set(facetRows.map((r) => r.action))].sort(),
    [facetRows]
  );
  const entityTypes = useMemo(
    () => [...new Set(facetRows.map((r) => r.entityType))].sort(),
    [facetRows]
  );
  // Actor and workspace are filtered by id, not by text: the endpoint takes
  // `actorUserId`/`workspaceId` as UUIDs and answers 422 on anything else, and
  // offers no name or email search. So these are pickers over the ids actually
  // present, rather than the free-text boxes they used to be.
  const actors = useMemo(
    () =>
      optionsFrom(
        facetRows,
        (r) => r.actorUserId,
        (r) => r.actorName ?? r.actorEmail ?? r.actorUserId ?? tx.unknown
      ),
    [facetRows, tx]
  );
  const workspaces = useMemo(() => {
    const options = optionsFrom(facetRows, (r) => r.workspaceId, (r) => r.workspaceName ?? r.workspaceId ?? "");
    // The store a link opened with may not be among the recent rows.
    return workspaceId && !options.some((o) => o.value === workspaceId)
      ? [...options, { value: workspaceId, label: workspaceId }]
      : options;
  }, [facetRows, workspaceId]);

  const resetPaging = () => setReveal(PAGE);
  const refreshAll = () => {
    void base.refresh();
    if (narrowed) void scoped.refresh();
  };

  const loaded = rows.length;
  const shown = Math.min(reveal, loaded);
  // `total` counts the whole match set server-side, so "there are more" is now
  // a fact rather than an inference from a window that came back looking full.
  const beyondWindow = total !== null && total > loaded;

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          <Button variant="outline" size="sm" onClick={refreshAll} disabled={loading}>
            <RefreshCw /> {tx.refresh}
          </Button>
        }
      />
      <DataState skeleton={<ListSkeleton variant="table" />} loading={loading} error={error} onRetry={refreshAll}>
        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-5">
          <NativeSelect
            aria-label={tx.actor}
            value={actorUserId}
            onChange={(e) => {
              setActorUserId(e.target.value);
              resetPaging();
            }}
          >
            <option value="">{tx.allActors}</option>
            {actors.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={tx.action}
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              resetPaging();
            }}
          >
            <option value="all">{tx.allActions}</option>
            {actions.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={tx.entityType}
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              resetPaging();
            }}
          >
            <option value="all">{tx.allEntities}</option>
            {entityTypes.map((t) => (
              <option key={t} value={t}>
                {humanize(t)}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={tx.workspace}
            value={workspaceId}
            onChange={(e) => {
              setWorkspaceId(e.target.value);
              resetPaging();
            }}
          >
            <option value="">{tx.allStores}</option>
            {workspaces.map((w) => (
              <option key={w.value} value={w.value}>
                {w.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            aria-label={tx.periodLabel}
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              resetPaging();
            }}
          >
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>
                {tx[p.label]}
              </option>
            ))}
          </NativeSelect>
        </div>

        {loaded === 0 ? (
          <EmptyBlock
            message={
              narrowed
                ? tx.noMatch
                : tx.empty
            }
          />
        ) : (
          <>
            <Panel flush>
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <Th>{tx.time}</Th>
                    <Th>{tx.actor}</Th>
                    <Th>{tx.action}</Th>
                    <Th>{tx.entity}</Th>
                    <Th>{tx.workspace}</Th>
                    <Th>{tx.ip}</Th>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.slice(0, reveal).map((r) => (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => setSelected(r)}>
                      <Td className="text-ink-soft">
                        <span title={formatDateTime(r.createdAt)}>{formatRelative(r.createdAt)}</span>
                      </Td>
                      <Td>
                        <span className="block">{r.actorName ?? "—"}</span>
                        {r.actorEmail && <span className="text-xs text-ink-soft">{r.actorEmail}</span>}
                      </Td>
                      <Td>
                        <Mono>{r.action}</Mono>
                      </Td>
                      <Td>
                        <span className="block">{r.entityLabel ?? r.entityId ?? "—"}</span>
                        <span className="text-xs text-ink-soft">{humanize(r.entityType)}</span>
                      </Td>
                      <Td className="text-ink-soft">{r.workspaceName ?? "—"}</Td>
                      <Td className="tabular font-mono text-xs text-ink-soft">{r.ip ?? "—"}</Td>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Panel>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-ink-soft">
              <span>
                {fmt(tx.showing, { shown: formatNumber(shown), loaded: formatNumber(loaded) })}
                {/* Only ever states a count the server actually reported. An
                    older build that sends no `total` leaves this off rather
                    than substituting the window size for it. */}
                {beyondWindow && fmt(tx.inTotal, { total: formatNumber(total) })}
              </span>
              {reveal < loaded && (
                <Button variant="outline" size="sm" onClick={() => setReveal((r) => r + PAGE)}>
                  {tx.loadMore}
                </Button>
              )}
            </div>
            {beyondWindow && (
              <p className="mt-1 text-xs text-ink-soft">
                {/* Counts what was actually loaded rather than the size asked
                    for: the two differ whenever the server returns short, and
                    quoting the request would describe a window that isn't the
                    one on screen. */}
                {fmt(tx.newest, { loaded: formatNumber(loaded), rest: formatNumber(total - loaded) })}
              </p>
            )}
          </>
        )}
      </DataState>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.action ?? ""}
        description={selected ? formatDateTime(selected.createdAt) : undefined}
      >
        {selected && (
          <div className="space-y-5">
            <dl>
              <DetailRow label={tx.actor}>
                {selected.actorName ?? "—"}
                {selected.actorEmail && ` · ${selected.actorEmail}`}
              </DetailRow>
              <DetailRow label={tx.action}>
                <Mono>{selected.action}</Mono>
              </DetailRow>
              <DetailRow label={tx.entity}>
                {humanize(selected.entityType)}
                {selected.entityLabel && ` · ${selected.entityLabel}`}
              </DetailRow>
              <DetailRow label={tx.entityId}>
                {selected.entityId ? <Mono>{selected.entityId}</Mono> : "—"}
              </DetailRow>
              <DetailRow label={tx.workspace}>{selected.workspaceName ?? "—"}</DetailRow>
              <DetailRow label={tx.ipAddress}>{selected.ip ?? "—"}</DetailRow>
              <DetailRow label={tx.agent}>
                <span className="text-xs">{selected.userAgent || "—"}</span>
              </DetailRow>
              <DetailRow label={tx.entryId}>
                <Mono>{selected.id}</Mono>
              </DetailRow>
            </dl>
            <div>
              <h3 className="mb-1.5 text-sm font-semibold text-ink">{tx.before}</h3>
              <JsonBlock value={selected.before} />
            </div>
            <div>
              <h3 className="mb-1.5 text-sm font-semibold text-ink">{tx.after}</h3>
              <JsonBlock value={selected.after} />
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
