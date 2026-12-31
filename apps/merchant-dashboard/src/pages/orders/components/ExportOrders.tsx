import { useEffect, useMemo, useState } from "react";
import { Alert, Button, ZLoader } from "@store-builder/ui";
import { exportFileStartOrders, type OrderExportCatalogue, type OrderExportParams } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { IconDownload } from "@/components/icons";
import { IconButton } from "@/components/IconButton";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { textIn, fmt, useLocale, useT, say, type Messages } from "@/i18n/LocaleContext";
import { Modal } from "@/components/Modal";
import { useToast } from "@/components/Toast";
import { formatNumber } from "@/lib/numbers";

const STRINGS = {
  en: {
    open: "Export",
    title: "Export orders",
    description: "A CSV file you can open in Excel or Google Sheets.",
    scopeFiltered: "Exports the orders matching your current search, dates and tab.",
    scopeSelected: "Exports the {count} orders you ticked.",
    scopeAll: "Exports every order in the store. Pick a tab or dates first to narrow it.",
    masked: "Phone numbers are partly hidden in the file unless your role may see customers' full numbers.",
    rowPer: "Rows",
    rowPerOrder: "One row per order",
    rowPerItem: "One row per product",
    columns: "Columns",
    selectAll: "Select all",
    reset: "Reset to default",
    perItemGroup: "Per product",
    none: "Pick at least one column.",
    limit: "A file holds up to {max} orders.",
    cancel: "Cancel",
    download: "Download CSV",
    downloading: "Preparing…",
    done: "Your orders file was downloaded.",
    prepare: "Prepare file",
    background: "The file is built in the background: the link arrives in your notifications and by email, and works for 7 days.",
    queued: "We're preparing your file. You'll get a notification with the link.",
  },
  ar: {
    open: "تصدير",
    title: "تصدير الطلبات",
    description: "ملف CSV يفتح في Excel أو Google Sheets.",
    scopeFiltered: "يصدّر الطلبات المطابقة للبحث والتواريخ والتبويب الحالي.",
    scopeSelected: "يصدّر الطلبات المحددة ({count}).",
    scopeAll: "يصدّر كل طلبات المتجر. اختر تبويبًا أو تواريخ أولًا لتحديد جزء منها.",
    masked: "تظهر أرقام الهواتف مخفية جزئيًا في الملف، إلا إذا كان دورك يسمح برؤية أرقام العملاء كاملة.",
    rowPer: "الصفوف",
    rowPerOrder: "صف لكل طلب",
    rowPerItem: "صف لكل منتج",
    columns: "الأعمدة",
    selectAll: "تحديد الكل",
    reset: "الرجوع للافتراضي",
    perItemGroup: "لكل منتج",
    none: "اختر عمودًا واحدًا على الأقل.",
    limit: "الملف يحمل حتى {max} طلب.",
    cancel: "إلغاء",
    download: "تنزيل CSV",
    downloading: "جارٍ التجهيز…",
    done: "تم تنزيل ملف الطلبات.",
    prepare: "تجهيز الملف",
    background: "يُجهَّز الملف في الخلفية: يصلك الرابط في الإشعارات وبالبريد، ويعمل لمدة 7 أيام.",
    queued: "جارٍ تجهيز الملف. سيصلك إشعار بالرابط.",
  },
} satisfies Messages;

type RowPer = "order" | "item";

/** The orders list's current filters, passed straight to the export. */
export type ExportOrdersFilters = Pick<OrderExportParams, "q" | "from" | "to" | "stage" | "sort"> & {
  /** Ticked orders, comma-separated (up to 100): the export takes only these. */
  ids?: string;
};

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/**
 * The "Export" button of the orders list and its dialog: one row per order or
 * per product, and which columns. The file is the list as it is filtered now.
 */
export function ExportOrders({
  filters,
  label,
  size,
}: {
  filters: ExportOrdersFilters;
  label?: string;
  size?: "sm";
}) {
  const t = useT(STRINGS);
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon={IconDownload} label={label ?? t.open} variant="outline" className={size ? undefined : "size-9"} onClick={() => setOpen(true)} />
      {open && <ExportOrdersDialog filters={filters} onClose={() => setOpen(false)} />}
    </>
  );
}

export function ExportOrdersDialog({ filters, onClose }: { filters: ExportOrdersFilters; onClose: () => void }) {
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const toast = useToast();
  const errorMessage = useErrorMessage();

  const [catalogue, setCatalogue] = useState<OrderExportCatalogue | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rowPer, setRowPer] = useState<RowPer>("order");
  // CSV, or an Excel workbook (the API's `format`).
  const [format, setFormat] = useState<"csv" | "xlsx">("csv");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiClient
      .getOrderExportColumns(workspaceId)
      .then((res) => {
        if (cancelled) return;
        setCatalogue(res);
        setSelected(res.defaults.order);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
    // errorMessage is stable per locale; the catalogue is loaded once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId]);

  // Per-product columns only make sense on a row-per-product file.
  const visible = useMemo(
    () => (catalogue ? catalogue.columns.filter((c) => rowPer === "item" || !c.perItem) : []),
    [catalogue, rowPer]
  );

  function changeRowPer(next: RowPer) {
    setRowPer(next);
    if (catalogue) setSelected(catalogue.defaults[next]);
  }

  function toggle(key: string) {
    setSelected((current) => (current.includes(key) ? current.filter((k) => k !== key) : [...current, key]));
  }

  const background = !filters.ids;

  async function download() {
    if (!catalogue) return;
    setBusy(true);
    setError(null);
    try {
      // In the catalogue's order, whatever order the boxes were ticked in.
      const columns = visible.filter((c) => selected.includes(c.key)).map((c) => c.key);
      const params = { ...filters, columns, rowPer, lang: locale === "ar" ? "ar" : "en", format } as Parameters<
        typeof apiClient.exportOrdersCsv
      >[1];
      // The whole list is built in the background (SPEC §4.3); ticked orders download now.
      if (background) {
        await exportFileStartOrders(apiClient, workspaceId, { ...params, format });
        toast.success(t.queued);
        onClose();
        return;
      }
      const blob = await apiClient.exportOrdersCsv(workspaceId, params);
      saveBlob(blob, `orders-${new Date().toISOString().slice(0, 10)}.${format}`);
      toast.success(t.done);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // Every filter of the list comes along (a product, a tag, a city…), not only the ones named in the type.
  const filtered = Object.entries(filters).some(([key, value]) => key !== "sort" && key !== "ids" && Boolean(value));
  const picked = filters.ids ? filters.ids.split(",").length : 0;
  const chosen = visible.filter((c) => selected.includes(c.key)).length;

  return (
    <Modal
      open
      onClose={busy ? () => undefined : onClose}
      title={t.title}
      description={t.description}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {t.cancel}
          </Button>
          <Button onClick={download} disabled={busy || !catalogue || chosen === 0}>
            {busy ? t.downloading : background ? t.prepare : format === "xlsx" ? t.download.replace("CSV", "Excel") : t.download}
          </Button>
        </>
      }
    >
      {loadError ? (
        <Alert variant="destructive">{loadError}</Alert>
      ) : !catalogue ? (
        <div className="flex justify-center py-8">
          <ZLoader size="sm" />
        </div>
      ) : (
        <div className="space-y-5">
          <p className="text-sm text-ink-soft">
            {picked ? fmt(t.scopeSelected, { count: picked }) : filtered ? t.scopeFiltered : t.scopeAll} {fmt(t.limit, { max: formatNumber(catalogue.maxOrders) })}
          </p>
          {background && <p className="text-sm text-ink-soft">{t.background}</p>}
          <p className="text-xs text-ink-soft">{t.masked}</p>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">{say(locale, { en: "File format", ar: "صيغة الملف" })}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {(["csv", "xlsx"] as const).map((kind) => (
                <label key={kind} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input type="radio" name="export-format" checked={format === kind} onChange={() => setFormat(kind)} />
                  {kind === "csv" ? "CSV" : "Excel (.xlsx)"}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 text-sm font-medium text-ink">{t.rowPer}</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {(["order", "item"] as const).map((mode) => (
                <label key={mode} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                  <input type="radio" name="export-row-per" checked={rowPer === mode} onChange={() => changeRowPer(mode)} />
                  {mode === "order" ? t.rowPerOrder : t.rowPerItem}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <legend className="text-sm font-medium text-ink">{t.columns}</legend>
              <div className="flex gap-3 text-xs">
                <button type="button" className="text-primary hover:underline" onClick={() => setSelected(visible.map((c) => c.key))}>
                  {t.selectAll}
                </button>
                <button type="button" className="text-primary hover:underline" onClick={() => setSelected(catalogue.defaults[rowPer])}>
                  {t.reset}
                </button>
              </div>
            </div>
            <div className="max-h-64 overflow-y-auto rounded-lg border border-line">
              <div className="grid grid-cols-1 gap-x-6 gap-y-1.5 p-3 sm:grid-cols-2">
                {visible.map((column) => (
                  <label key={column.key} className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                    <input type="checkbox" checked={selected.includes(column.key)} onChange={() => toggle(column.key)} />
                    <span>{textIn(column.label, locale)}</span>
                    {column.perItem && <span className="text-xs text-ink-soft">· {t.perItemGroup}</span>}
                  </label>
                ))}
              </div>
            </div>
            {chosen === 0 && <p className="mt-2 text-xs text-danger">{t.none}</p>}
          </fieldset>

          {error && <Alert variant="destructive">{error}</Alert>}
        </div>
      )}
    </Modal>
  );
}
