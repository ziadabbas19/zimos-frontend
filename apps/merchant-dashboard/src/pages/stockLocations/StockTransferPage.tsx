import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { IconDelete, IconProducts } from "@/components/icons";
import { Alert, cn, Button, Input } from "@store-builder/ui";
import {
  stockLocationStock,
  stockLocationsList,
  stockTransferCancel,
  stockTransferCreate,
  stockTransferGet,
  stockTransferReceive,
  stockTransferSend,
  stockTransferUpdate,
  type StockTransferDetail,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { formatDateTime } from "@/lib/format";
import { fmt, useT } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { TABLE_HEAD } from "@/components/tableHead";
import { DataState } from "@/components/DataState";
import { Section } from "@/components/Section";
import { Select } from "@/components/Select";
import { StatusBadge } from "@/components/StatusBadge";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Textarea } from "@/components/Textarea";
import { ListToolbar } from "@/components/list";
import { useToast } from "@/components/Toast";
import { lineName, units, unitsText, useCanManageStock, useStockError } from "./stockHelpers";
import { STOCK_LOCATION_STRINGS } from "./stockLocationStrings";

interface DraftLine {
  variantId: string;
  name: string;
  quantity: number;
  /** What the source can give now, when known. */
  free: number | null;
}

/**
 * One transfer (/stock-transfers/:transferId; "new" starts one, inventory.manage to
 * change it). A draft picks where from and where to and the products, out of what
 * the source holds now with what is free there; it is saved, sent or cancelled.
 * Sending takes the units out of the source. On its way, each line is received
 * with what arrived (the units sent unless changed); the rest is lost, shown on
 * the line and in total, and taken off the store's stock by the server.
 */
export function StockTransferPage() {
  const t = useT(STOCK_LOCATION_STRINGS);
  const { transferId = "new" } = useParams();
  const isNew = transferId === "new";
  const navigate = useNavigate();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const stockError = useStockError();
  const canManage = useCanManageStock();

  const locations = useAsync(() => stockLocationsList(apiClient, workspaceId), [workspaceId]);
  const loaded = useAsync(
    () => (isNew ? Promise.resolve(null) : stockTransferGet(apiClient, workspaceId, transferId).then((r) => r.transfer)),
    [workspaceId, transferId]
  );
  const transfer: StockTransferDetail | null = loaded.data;
  const status = transfer?.status ?? "draft";
  const editing = canManage && status === "draft";

  // The draft as it is being written; filled from the saved one when it loads.
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [received, setReceived] = useState<Record<string, string>>({});
  // Each version of the saved transfer, once, as it arrives (not in an effect: no second render).
  const [shown, setShown] = useState<StockTransferDetail | null>(null);
  if (transfer && transfer !== shown) {
    setShown(transfer);
    setFromId(transfer.from.id);
    setToId(transfer.to.id);
    setNote(transfer.note ?? "");
    setLines(
      transfer.items
        .filter((i) => i.variantId)
        .map((i) => ({ variantId: i.variantId as string, name: lineName(i), quantity: i.quantity, free: i.freeAtSource }))
    );
    setReceived(Object.fromEntries(transfer.items.map((i) => [i.id, String(i.quantity)])));
  }

  // Products to add: what the source holds now.
  const [draftQ, setDraftQ] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setQ(draftQ.trim()), 350);
    return () => window.clearTimeout(timer);
  }, [draftQ]);
  const source = useAsync(
    () => (editing && fromId ? stockLocationStock(apiClient, workspaceId, fromId, { q: q || undefined, limit: 30 }) : Promise.resolve(null)),
    [workspaceId, editing, fromId, q]
  );
  const chosen = new Set(lines.map((l) => l.variantId));
  const sourceName = locations.data?.locations.find((l) => l.id === fromId)?.name ?? "";

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"send" | "cancel" | null>(null);

  const sameLocation = fromId !== "" && fromId === toId;
  const overFree = lines.find((l) => l.free !== null && l.quantity > l.free);
  // Said as soon as the form is begun: both buttons below wait for it.
  const begun = fromId !== "" || toId !== "" || lines.length > 0;
  const draftProblem = !begun ? null : !fromId || !toId ? t.pickBoth : sameLocation ? t.sameLocation : lines.length === 0 ? t.noLines : null;
  const canSave = editing && fromId !== "" && toId !== "" && !sameLocation && lines.length > 0;

  const payload = () => ({
    fromLocationId: fromId,
    toLocationId: toId,
    note: note.trim() || null,
    items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })),
  });

  // A new transfer whose sending failed is already a draft on the server: the next try changes that one.
  const made = useRef<string | null>(null);

  // Typed and not saved: the draft against the saved one, or what arrived against what was sent.
  const itemsOf = (rows: { variantId: string | null; quantity: number }[]) => rows.filter((r) => r.variantId).map((r) => [r.variantId, r.quantity]);
  const draftNow = JSON.stringify([fromId, toId, note.trim(), itemsOf(lines)]);
  const draftSaved = JSON.stringify(transfer ? [transfer.from.id, transfer.to.id, transfer.note ?? "", itemsOf(transfer.items)] : ["", "", "", []]);
  const receivedTyped = status === "in_transit" && Boolean(transfer?.items.some((i) => (received[i.id] ?? String(i.quantity)) !== String(i.quantity)));
  useReportDirty(canManage && (isNew || transfer !== null) && (editing ? draftNow !== draftSaved : receivedTyped));

  /** Saves the draft; answers its id. */
  async function saveDraft(): Promise<string> {
    const id = isNew ? made.current : transferId;
    if (!id) {
      const { transfer: created } = await stockTransferCreate(apiClient, workspaceId, payload());
      made.current = created.id;
      return created.id;
    }
    const { transfer: saved } = await stockTransferUpdate(apiClient, workspaceId, id, payload());
    if (!isNew) loaded.setData(saved);
    return saved.id;
  }

  /** A new transfer's page becomes that transfer's. */
  function goTo(id: string) {
    made.current = null;
    navigate(`/stock-transfers/${id}`, { replace: true });
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(stockError(err));
    } finally {
      setBusy(false);
    }
  }

  const receivedOf = (itemId: string, sent: number) => {
    const n = Math.floor(Number(received[itemId]));
    return Number.isFinite(n) ? Math.min(sent, Math.max(0, n)) : sent;
  };
  const lostPreview = (transfer?.items ?? []).reduce((sum, i) => sum + (i.quantity - receivedOf(i.id, i.quantity)), 0);

  const title = isNew ? t.transferTitleNew : transfer ? fmt(t.number, { n: transfer.number }) : t.transfersTitle;
  const placeOptions = (locations.data?.locations ?? []).filter((l) => !l.archivedAt);

  return (
    <div>
      <PageHeader
        title={title}
        titleBadge={transfer ? <StatusBadge value={transfer.status} text={t[`status_${transfer.status}`]} /> : undefined}
        detail={
          transfer
            ? [
                transfer.createdBy && fmt(t.createdBy, { name: transfer.createdBy.name }),
                transfer.sentAt && fmt(t.sentAt, { date: formatDateTime(transfer.sentAt) }),
                transfer.receivedAt && fmt(t.receivedAt, { date: formatDateTime(transfer.receivedAt) }),
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        back={{ to: "/stock-transfers", label: t.transfersTitle }}
      />

      <DataState loading={(!isNew && loaded.loading && !transfer) || (locations.loading && !locations.data)} error={loaded.error ?? locations.error} onRetry={() => loaded.refresh()}>
        <div className="space-y-4">
          {error && (
            <Alert variant="danger" role="alert">
              {error}
            </Alert>
          )}
          {transfer && transfer.units.lost > 0 && (
            <Alert variant="danger" role="status">
              {fmt(t.lostTotal, { count: unitsText(transfer.units.lost) })}
            </Alert>
          )}

          {editing ? (
            <Section title={t.lines} icon={IconProducts} tone="teal">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
                  {t.from}
                  <Select value={fromId} className="h-11" onChange={(e) => setFromId(e.target.value)}>
                    <option value="">{t.pick}</option>
                    {placeOptions.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
                  {t.to}
                  <Select value={toId} className="h-11" onChange={(e) => setToId(e.target.value)}>
                    <option value="">{t.pick}</option>
                    {placeOptions.filter((l) => l.id !== fromId || l.id === toId).map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </Select>
                </label>
              </div>
              {draftProblem && <p className={cn("mt-2 text-sm", sameLocation ? "text-danger" : "text-ink-soft")}>{draftProblem}</p>}

              {lines.length > 0 && (
                <ul className="mt-4 divide-y divide-line rounded-[0.5rem] border border-line">
                  {lines.map((line) => (
                    <li key={line.variantId} className="flex flex-wrap items-center gap-3 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 text-ink">{line.name}</span>
                      {line.free !== null && (
                        <span className={line.quantity > line.free ? "font-semibold text-danger" : "text-ink-soft"}>
                          {t.freeAtSource}: {units(line.free)}
                        </span>
                      )}
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        value={line.quantity}
                        aria-label={line.name}
                        onChange={(e) => {
                          const quantity = Math.max(1, Math.floor(Number(e.target.value) || 1));
                          setLines((prev) => prev.map((l) => (l.variantId === line.variantId ? { ...l, quantity } : l)));
                        }}
                        className="h-11 w-24"
                      />
                      <button
                        type="button"
                        onClick={() => setLines((prev) => prev.filter((l) => l.variantId !== line.variantId))}
                        aria-label={fmt(t.remove, { name: line.name })}
                        className="inline-flex size-11 cursor-pointer items-center justify-center rounded-md text-ink-soft hover:text-danger focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <IconDelete className="size-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {overFree && overFree.free !== null && (
                <p className="mt-2 text-sm text-danger">{fmt(t.overFree, { name: overFree.name, n: units(overFree.free) })}</p>
              )}

              <fieldset className="mt-4">
                <legend className="mb-1 text-sm font-medium text-ink">{t.addProducts}</legend>
                {!fromId ? (
                  <p className="text-sm text-ink-soft">{t.pickSourceFirst}</p>
                ) : (
                  <>
                    <p className="mb-2 text-xs text-ink-soft">{fmt(t.addHint, { name: sourceName })}</p>
                    <ListToolbar search={{ value: draftQ, onChange: setDraftQ, placeholder: t.searchStock, label: t.addProducts }} />
                    <ul className="mt-2 divide-y divide-line">
                      {(source.data?.items ?? [])
                        .filter((i) => !chosen.has(i.variantId) && i.free > 0)
                        .map((item) => (
                          <li key={item.variantId} className="flex flex-wrap items-center gap-3 py-1.5 text-sm">
                            <span className="min-w-0 flex-1 text-ink">{lineName(item)}</span>
                            <span className="text-ink-soft tabular-nums">
                              {t.freeAtSource}: {units(item.free)}
                            </span>
                            <Button
                              type="button"
                              variant="outline"
                              className="min-h-11"
                              onClick={() => setLines((prev) => [...prev, { variantId: item.variantId, name: lineName(item), quantity: 1, free: item.free }])}
                            >
                              {t.add}
                            </Button>
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </fieldset>

              <label className="mt-4 flex flex-col gap-1.5 text-sm font-medium text-ink">
                {t.note}
                <Textarea value={note} maxLength={500} rows={2} onChange={(e) => setNote(e.target.value)} />
              </label>

              <div className="mt-4 flex flex-wrap justify-end gap-2">
                {!isNew && (
                  <Button type="button" variant="ghost" className="min-h-11" disabled={busy} onClick={() => setConfirm("cancel")}>
                    {t.cancelTransfer}
                  </Button>
                )}
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  disabled={busy || !canSave}
                  onClick={() =>
                    run(async () => {
                      const id = await saveDraft();
                      toast.success(t.saved);
                      if (isNew) goTo(id);
                    })
                  }
                >
                  {t.saveDraft}
                </Button>
                <Button type="button" className="min-h-11" disabled={busy || !canSave || Boolean(overFree)} onClick={() => setConfirm("send")}>
                  {t.send}
                </Button>
              </div>
            </Section>
          ) : (
            transfer && (
              <Section title={fmt(t.route, { from: transfer.from.name, to: transfer.to.name })} detail={transfer.note ?? undefined} flush>
                {status === "in_transit" && canManage && <p className="px-4 pt-3 text-sm text-ink-soft">{t.receiveHint}</p>}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className={TABLE_HEAD}>
                        <th scope="col" className="px-4 text-start">
                          {t.product}
                        </th>
                        <th scope="col" className="px-4 text-end">
                          {t.sent}
                        </th>
                        <th scope="col" className="px-4 text-end">
                          {t.received}
                        </th>
                        <th scope="col" className="px-4 text-end">
                          {t.lost}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {transfer.items.map((item) => {
                        const name = item.variantId ? lineName(item) : `${item.productName} (${t.deleted})`;
                        const receiving = status === "in_transit" && canManage;
                        const lost = receiving ? item.quantity - receivedOf(item.id, item.quantity) : (item.lost ?? 0);
                        return (
                          <tr key={item.id}>
                            <td className="px-4 py-2 text-ink">{name}</td>
                            <td className="px-4 py-2 text-end tabular-nums">{units(item.quantity)}</td>
                            <td className="px-4 py-2 text-end tabular-nums">
                              {receiving ? (
                                <Input
                                  type="number"
                                  inputMode="numeric"
                                  min={0}
                                  max={item.quantity}
                                  value={received[item.id] ?? String(item.quantity)}
                                  aria-label={fmt(t.receivedQuantity, { name })}
                                  onChange={(e) => setReceived((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                  className="ms-auto h-11 w-24"
                                />
                              ) : item.quantityReceived === null ? (
                                "—"
                              ) : (
                                units(item.quantityReceived)
                              )}
                            </td>
                            <td className={`px-4 py-2 text-end tabular-nums ${lost > 0 ? "font-semibold text-danger" : "text-ink-soft"}`}>
                              {status === "draft" || status === "cancelled" || (status === "in_transit" && !receiving) ? "—" : units(lost)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {status === "in_transit" && canManage && (
                  <div className="flex flex-wrap items-center justify-end gap-3 px-4 py-3">
                    {lostPreview > 0 && <span className="text-sm font-semibold text-danger">{fmt(t.lostPreview, { count: unitsText(lostPreview) })}</span>}
                    <Button
                      type="button"
                      className="min-h-11"
                      disabled={busy}
                      onClick={() =>
                        run(async () => {
                          const items = transfer.items.map((i) => ({ itemId: i.id, quantityReceived: receivedOf(i.id, i.quantity) }));
                          const { transfer: done } = await stockTransferReceive(apiClient, workspaceId, transfer.id, items);
                          loaded.setData(done);
                          toast.success(fmt(t.receivedDone, { name: done.to.name }));
                        })
                      }
                    >
                      {t.receive}
                    </Button>
                  </div>
                )}
              </Section>
            )
          )}
        </div>
      </DataState>

      <ConfirmDialog
        open={confirm === "send"}
        title={fmt(t.sendTitle, { n: transfer?.number ?? "" })}
        description={fmt(t.sendDescription, {
          from: sourceName,
          to: locations.data?.locations.find((l) => l.id === toId)?.name ?? "",
        })}
        confirmLabel={t.send}
        cancelLabel={t.cancel}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            const id = await saveDraft();
            const { transfer: sent } = await stockTransferSend(apiClient, workspaceId, id);
            setConfirm(null);
            toast.success(t.sentDone);
            if (isNew) goTo(id);
            else loaded.setData(sent);
          } catch (err) {
            throw new Error(stockError(err));
          }
        }}
      />
      <ConfirmDialog
        open={confirm === "cancel"}
        title={t.cancelTitle}
        description={t.cancelDescription}
        confirmLabel={t.cancelTransfer}
        cancelLabel={t.keep}
        destructive
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            const { transfer: cancelled } = await stockTransferCancel(apiClient, workspaceId, transferId);
            setConfirm(null);
            loaded.setData(cancelled);
            toast.success(t.cancelled);
          } catch (err) {
            throw new Error(stockError(err));
          }
        }}
      />
    </div>
  );
}
