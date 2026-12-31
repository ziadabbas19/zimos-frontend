import { useState } from "react";
import { Ban, RefreshCw, Undo2 } from "lucide-react";
import { Button, TableBody, TableHeader, TableRow } from "@store-builder/ui";
import type {
  AdminRiskIdentifierType as IdentifierType,
  AdminRiskSignal as Signal,
  AdminRiskSignalReason,
} from "@store-builder/api-client";
import { CanLink } from "@/components/Can";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock, ListSkeleton } from "@/components/DataState";
import { FilterChips, NativeSelect } from "@/components/forms";
import { Mono, Panel, Table, Td, Th } from "@/components/Panel";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import * as adminApi from "@/lib/adminApi";
import { formatDateTime, formatRate, formatRelative } from "@/lib/format";
import { Pager } from "@/pages/BlocklistPage";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    phones: "Phones",
    emails: "Emails",
    addresses: "Addresses",
    multi: "Several stores",
    refusals: "Many refusals",
    didBlock: "{name} is now blocked in every workspace.",
    didUnblock: "{name} unblocked.",
    title: "Fraud signals",
    description: "Phones, emails and addresses that repeat across stores or keep refusing orders.",
    refresh: "Refresh",
    window: "Window",
    lastDays: "Last {n} days",
    storesMin: "Stores at least",
    refusedMin: "Refused at least",
    explain:
      "Showing identifiers that ordered in at least {stores} stores, or had at least {refused} cancelled or returned orders making up {rate} or more of their orders, in the last {days} days. Unpaid online orders are not counted.",
    empty: "No identifier crosses these thresholds.",
    identifier: "Identifier",
    stores: "Stores",
    orders: "Orders",
    cancelled: "Cancelled / returned",
    lastOrder: "Last order",
    why: "Why",
    actions: "Actions",
    deletedStore: "Deleted workspace",
    more: " +{n} more",
    blocked: "Blocked",
    unblockNamed: "Unblock {name}",
    unblock: "Unblock",
    blocking: "Blocking…",
    block: "Block",
  },
  ar: {
    phones: "الهواتف",
    emails: "البريد الإلكتروني",
    addresses: "العناوين",
    multi: "عدة متاجر",
    refusals: "رفض متكرر",
    didBlock: "أصبح {name} محظورًا في جميع المتاجر.",
    didUnblock: "تم إلغاء حظر {name}.",
    title: "مؤشرات الاحتيال",
    description: "هواتف وعناوين بريد وعناوين شحن تتكرر بين المتاجر أو ترفض الطلبات باستمرار.",
    refresh: "تحديث",
    window: "الفترة",
    lastDays: "آخر {n} يومًا",
    storesMin: "متاجر على الأقل",
    refusedMin: "رفض على الأقل",
    explain:
      "تظهر البيانات التي طلبت من عدد متاجر لا يقل عن {stores}، أو كان لها عدد طلبات ملغاة أو مرتجعة لا يقل عن {refused} تمثل {rate} أو أكثر من طلباتها، خلال آخر {days} يومًا. لا تُحتسب الطلبات الإلكترونية غير المدفوعة.",
    empty: "لا توجد بيانات تتجاوز هذه الحدود.",
    identifier: "البيانات",
    stores: "المتاجر",
    orders: "الطلبات",
    cancelled: "ملغاة / مرتجعة",
    lastOrder: "آخر طلب",
    why: "السبب",
    actions: "الإجراءات",
    deletedStore: "متجر محذوف",
    more: " و{n} غيرها",
    blocked: "محظور",
    unblockNamed: "إلغاء حظر {name}",
    unblock: "إلغاء الحظر",
    blocking: "جارٍ الحظر…",
    block: "حظر",
  },
} satisfies Messages;

const WINDOWS = [30, 90, 180, 365];
const MIN_STORES = [2, 3, 5, 10];
const MIN_REFUSED = [2, 3, 5, 10];

function reasonLabels(): Record<AdminRiskSignalReason, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    multi_store: tx.multi,
    high_refusal: tx.refusals,
  };
}

/** The reason stored with a one-click block — the evidence, in words. */
function blockReason(s: Signal, windowDays: number): string {
  const parts = [`ordered in ${s.workspaceCount} store${s.workspaceCount === 1 ? "" : "s"}`];
  if (s.refusedCount > 0) parts.push(`${s.refusedCount} of ${s.orderCount} orders cancelled or returned`);
  return `Fraud signal: ${parts.join("; ")} (last ${windowDays} days)`;
}

export function FraudSignalsPage() {
  const tx = useT(STRINGS);
  const { can } = useAuth();
  const toast = useToast();
  const typeOptions: Array<{ value: IdentifierType; label: string }> = [
    { value: "phone", label: tx.phones },
    { value: "email", label: tx.emails },
    { value: "address", label: tx.addresses },
  ];
  const [type, setType] = useState<IdentifierType>("phone");
  const [windowDays, setWindowDays] = useState(90);
  const [minWorkspaces, setMinWorkspaces] = useState(3);
  const [minRefused, setMinRefused] = useState(3);
  // Any filter change starts again from the first page (see BlocklistPage).
  const filterKey = [type, windowDays, minWorkspaces, minRefused].join("|");
  const [page, setPage] = useState({ key: filterKey, offset: 0 });
  const offset = page.key === filterKey ? page.offset : 0;
  const setOffset = (next: number) => setPage({ key: filterKey, offset: next });
  // Rows being blocked or unblocked right now, by value.
  const [pending, setPending] = useState<Set<string>>(new Set());

  const { data, loading, error, refresh, setData } = useAsync(
    () => adminApi.listRiskSignals({ type, windowDays, minWorkspaces, minRefused, offset }),
    [type, windowDays, minWorkspaces, minRefused, offset]
  );

  const signals = data?.signals ?? [];
  const thresholds = data?.thresholds;

  function patchRow(value: string, patch: Partial<Signal>) {
    setData((prev) => {
      if (!prev) throw new Error("Signals not loaded.");
      return { ...prev, signals: prev.signals.map((s) => (s.value === value ? { ...s, ...patch } : s)) };
    });
  }

  async function withPending(value: string, run: () => Promise<void>) {
    setPending((p) => new Set(p).add(value));
    try {
      await run();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPending((p) => {
        const next = new Set(p);
        next.delete(value);
        return next;
      });
    }
  }

  const block = (s: Signal) =>
    withPending(s.value, async () => {
      const { entry } = await adminApi.blockIdentifier({
        ...s.block,
        reason: blockReason(s, thresholds?.windowDays ?? windowDays),
        source: "signal",
      });
      patchRow(s.value, { blocked: true, blocklistEntryId: entry.id });
      toast.success(fmt(tx.didBlock, { name: s.label }));
    });

  const unblock = (s: Signal) =>
    withPending(s.value, async () => {
      if (!s.blocklistEntryId) return;
      await adminApi.deleteBlocklistEntry(s.blocklistEntryId);
      patchRow(s.value, { blocked: false, blocklistEntryId: null });
      toast.success(fmt(tx.didUnblock, { name: s.label }));
    });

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

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <FilterChips options={typeOptions} value={type} onChange={setType} />
        <div className="flex flex-wrap items-end gap-3">
          <Threshold label={tx.window} value={windowDays} options={WINDOWS} format={(d) => fmt(tx.lastDays, { n: d })} onChange={setWindowDays} />
          <Threshold label={tx.storesMin} value={minWorkspaces} options={MIN_STORES} onChange={setMinWorkspaces} />
          <Threshold label={tx.refusedMin} value={minRefused} options={MIN_REFUSED} onChange={setMinRefused} />
        </div>
      </div>

      {thresholds && (
        <p className="mb-3 text-sm text-ink-soft">
          {fmt(tx.explain, {
            stores: thresholds.minWorkspaces,
            refused: thresholds.minRefused,
            rate: formatRate(thresholds.minRefusalRate, 0),
            days: thresholds.windowDays,
          })}
        </p>
      )}

      <DataState skeleton={<ListSkeleton variant="table" />} loading={loading && !data} error={error} onRetry={() => void refresh()}>
        {signals.length === 0 ? (
          <EmptyBlock message={tx.empty} />
        ) : (
          <Panel flush>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <Th>{tx.identifier}</Th>
                  <Th>{tx.stores}</Th>
                  <Th className="text-end">{tx.orders}</Th>
                  <Th className="text-end">{tx.cancelled}</Th>
                  <Th>{tx.lastOrder}</Th>
                  <Th>{tx.why}</Th>
                  <Th className="text-end">
                    <span className="sr-only">{tx.actions}</span>
                  </Th>
                </TableRow>
              </TableHeader>
              <TableBody>
                {signals.map((s) => (
                  <SignalRow
                    key={s.value}
                    signal={s}
                    busy={pending.has(s.value)}
                    canManage={can(P.RISK_MANAGE)}
                    onBlock={() => void block(s)}
                    onUnblock={() => void unblock(s)}
                  />
                ))}
              </TableBody>
            </Table>
          </Panel>
        )}
        {data && <Pager total={data.total} limit={data.limit} offset={offset} onOffset={setOffset} />}
      </DataState>
    </div>
  );
}

function Threshold({
  label,
  value,
  options,
  format = String,
  onChange,
}: {
  label: string;
  value: number;
  options: number[];
  format?: (n: number) => string;
  onChange: (n: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-medium text-ink-soft">
      {label}
      <NativeSelect className="h-9 w-36" value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {options.map((o) => (
          <option key={o} value={o}>
            {format(o)}
          </option>
        ))}
      </NativeSelect>
    </label>
  );
}

function SignalRow({
  signal: s,
  busy,
  canManage,
  onBlock,
  onUnblock,
}: {
  signal: Signal;
  busy: boolean;
  canManage: boolean;
  onBlock: () => void;
  onUnblock: () => void;
}) {
  const tx = useT(STRINGS);
  const shown = s.workspaces.slice(0, 3);
  const more = s.workspaceCount - shown.length;
  return (
    <TableRow>
      <Td className="max-w-80">
        <span className="block truncate font-medium" title={s.label}>
          {s.label || "—"}
        </span>
        {s.type === "phone" && s.value !== s.label && <Mono className="mt-1 inline-block">{s.value}</Mono>}
      </Td>
      <Td className="max-w-64 text-sm">
        <span className="tabular font-semibold">{s.workspaceCount}</span>
        <span className="block truncate text-xs text-ink-soft">
          {shown.map((w, i) => (
            <span key={w.id}>
              {i > 0 && ", "}
              <CanLink permission={P.WORKSPACES_VIEW} to={`/workspaces/${w.id}`} className="hover:text-primary">
                {w.name ?? tx.deletedStore}
              </CanLink>
            </span>
          ))}
          {more > 0 && fmt(tx.more, { n: more })}
        </span>
      </Td>
      <Td className="tabular text-end">{s.orderCount}</Td>
      <Td className="tabular text-end">
        {s.refusedCount}
        {s.refusalRate !== null && s.refusedCount > 0 && (
          <span className="block text-xs text-ink-soft">{formatRate(s.refusalRate, 0)}</span>
        )}
      </Td>
      <Td className="whitespace-nowrap text-sm">
        <span title={formatDateTime(s.lastSeenAt)}>{formatRelative(s.lastSeenAt)}</span>
      </Td>
      <Td>
        <div className="flex flex-wrap gap-1">
          {s.reasons.map((r) => (
            <StatusBadge key={r} tone={r === "high_refusal" ? "danger" : "warning"}>
              {reasonLabels()[r] ?? r}
            </StatusBadge>
          ))}
        </div>
      </Td>
      <Td className="text-end whitespace-nowrap">
        {s.blocked ? (
          <div className="flex items-center justify-end gap-2">
            <StatusBadge tone="danger" dot>
              {tx.blocked}
            </StatusBadge>
            {canManage && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={onUnblock} aria-label={fmt(tx.unblockNamed, { name: s.label })}>
                <Undo2 /> {tx.unblock}
              </Button>
            )}
          </div>
        ) : (
          canManage && (
            <Button size="sm" variant="outline" disabled={busy} onClick={onBlock}>
              <Ban /> {busy ? tx.blocking : tx.block}
            </Button>
          )
        )}
      </Td>
    </TableRow>
  );
}
