import { useId, useMemo, useState } from "react";
import { IconArrowDown, IconArrowUp } from "@/components/icons";
import { Alert, Button, cn } from "@store-builder/ui";
import {
  ApiError,
  DEFAULT_CATALOG_SETTINGS,
  type CatalogDefaultSort,
  type CatalogFilter,
  type StorefrontCatalogSettings,
} from "@store-builder/api-client";
import { SettingsGroup, SettingsRow, SettingsSwitch } from "@/components/settings";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { pluralOf } from "@/lib/plural";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/errorMessages";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Select } from "@/components/Select";
import { useToast } from "@/components/Toast";

/**
 * Role keys that can change it: the PATCH needs website.edit — the same
 * roles the checkout-fields card lets edit (see CheckoutSettingsSection).
 */
const EDITOR_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager", "editor"]);

const SORTS: readonly CatalogDefaultSort[] = ["newest", "price_asc", "price_desc", "name", "position", "best_selling"];

const STRINGS = {
  en: {
    sidebar: "Show the filter sidebar",
    sidebarHint: "On phones it opens as a panel from the “Filter” button.",
    defaultSort: "Sort products by default by",
    sort_newest: "Newest first",
    sort_price_asc: "Price: low to high",
    sort_price_desc: "Price: high to low",
    sort_name: "Name",
    sort_position: "Featured (your collection order)",
    sort_best_selling: "Best selling (last 90 days)",
    filters: "Filters in the sidebar",
    filtersHint: "Tick the filters to show; the arrows set their order. All product options shows every option together; tick one option to give it a place of its own.",
    notShown: "Not shown",
    filter_collections: "Collections",
    filter_price: "Price",
    filter_tags: "Tags",
    filter_options: "All product options",
    filter_optionsHint: "Every option your products use, such as size and colour.",
    optionUsed_one: "An option of one product, by the name you gave it.",
    optionUsed_other: "An option of {n} products, by the name you gave it.",
    optionUnused: "An option no product uses now.",
    moveUp: "Move {name} up",
    moveDown: "Move {name} down",
    noOptions: "Options appear here once your products have variants with options such as size or colour.",
    readOnly: "Only the store owner, a workspace manager or an editor can change the product listing.",
    save: "Save listing settings",
    saving: "Saving…",
    reset: "Discard changes",
    saved: "Listing settings saved.",
  },
  ar: {
    sidebar: "إظهار الشريط الجانبي للتصفية",
    sidebarHint: "على الهاتف يُفتح كلوحة من زر «تصفية».",
    defaultSort: "ترتيب المنتجات افتراضيًا حسب",
    sort_newest: "الأحدث أولًا",
    sort_price_asc: "السعر: من الأقل إلى الأعلى",
    sort_price_desc: "السعر: من الأعلى إلى الأقل",
    sort_name: "الاسم",
    sort_position: "المميزة (ترتيبك داخل المجموعة)",
    sort_best_selling: "الأكثر مبيعًا (آخر 90 يومًا)",
    filters: "المرشحات في الشريط الجانبي",
    filtersHint: "حدّد المرشحات التي تظهر، واستخدم الأسهم لترتيبها. «كل خيارات المنتجات» يعرض الخيارات معًا؛ حدّد خيارًا بعينه ليظهر في مكان خاص به.",
    notShown: "غير ظاهرة",
    filter_collections: "المجموعات",
    filter_price: "السعر",
    filter_tags: "الوسوم",
    filter_options: "كل خيارات المنتجات",
    filter_optionsHint: "كل خيار تستخدمه منتجاتك، مثل المقاس واللون.",
    optionUsed_one: "خيار في منتج واحد، بالاسم الذي كتبته.",
    optionUsed_two: "خيار في منتجين، بالاسم الذي كتبته.",
    optionUsed_few: "خيار في {n} منتجات، بالاسم الذي كتبته.",
    optionUsed_other: "خيار في {n} منتجًا، بالاسم الذي كتبته.",
    optionUnused: "خيار لا يستخدمه أي منتج الآن.",
    moveUp: "تحريك {name} لأعلى",
    moveDown: "تحريك {name} لأسفل",
    noOptions: "تظهر الخيارات هنا بعد إضافة متغيرات لمنتجاتك بخيارات مثل المقاس أو اللون.",
    readOnly: "يمكن لمالك المتجر أو مدير مساحة العمل أو المحرر فقط تغيير طريقة عرض المنتجات.",
    save: "حفظ إعدادات العرض",
    saving: "جارٍ الحفظ…",
    reset: "تجاهل التغييرات",
    saved: "تم حفظ إعدادات العرض.",
  },
} satisfies Messages;

const ARROW =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[0.5rem] text-ink-soft hover:bg-wash/4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-40";

/** One row of the filter list: a filter and whether it is shown. */
interface Row {
  filter: CatalogFilter;
  enabled: boolean;
}

const keyOf = (f: CatalogFilter) => (f.key === "option" ? `option:${f.name}` : f.key);

function readSettings(raw: unknown): StorefrontCatalogSettings {
  const value = raw && typeof raw === "object" ? (raw as Partial<StorefrontCatalogSettings>) : {};
  return {
    sidebar_enabled: typeof value.sidebar_enabled === "boolean" ? value.sidebar_enabled : DEFAULT_CATALOG_SETTINGS.sidebar_enabled,
    default_sort: SORTS.includes(value.default_sort as CatalogDefaultSort)
      ? (value.default_sort as CatalogDefaultSort)
      : DEFAULT_CATALOG_SETTINGS.default_sort,
    filters: Array.isArray(value.filters) ? value.filters : DEFAULT_CATALOG_SETTINGS.filters,
  };
}

/** The shown filters in their order, then every other one the store could show. */
function toRows(settings: StorefrontCatalogSettings, optionNames: string[]): Row[] {
  const all: CatalogFilter[] = [
    { key: "collections" },
    { key: "price" },
    { key: "options" },
    { key: "tags" },
    ...optionNames.map((name) => ({ key: "option" as const, name })),
  ];
  const enabled = settings.filters.filter((f) => all.some((a) => keyOf(a) === keyOf(f)) || f.key === "option");
  const shown = new Set(enabled.map(keyOf));
  return [
    ...enabled.map((filter) => ({ filter, enabled: true })),
    ...all.filter((f) => !shown.has(keyOf(f))).map((filter) => ({ filter, enabled: false })),
  ];
}

export function CatalogSettingsSection() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { currentWorkspace, applySavedWorkspace } = useWorkspace();
  const sortId = useId();
  const optionNames = useAsync(() => apiClient.listCatalogOptionNames(workspaceId), [workspaceId]);

  const stored = useMemo(
    () => readSettings(currentWorkspace?.settings?.storefront_catalog),
    [currentWorkspace?.settings?.storefront_catalog]
  );
  const names = useMemo(() => (optionNames.data ?? []).map((o) => o.name), [optionNames.data]);
  const [saved, setSaved] = useState(stored);
  const [sidebar, setSidebar] = useState(stored.sidebar_enabled);
  const [sort, setSort] = useState<CatalogDefaultSort>(stored.default_sort);
  const [rows, setRows] = useState<Row[]>(() => toRows(stored, []));
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Option names arrive after the first render: add them to the list without undoing edits.
  const [namesSeen, setNamesSeen] = useState<string[]>([]);
  if (names !== namesSeen) {
    setNamesSeen(names);
    const present = new Set(rows.map((r) => keyOf(r.filter)));
    const extra = names.filter((n) => !present.has(`option:${n}`)).map((name) => ({
      filter: { key: "option" as const, name },
      enabled: false,
    }));
    if (extra.length > 0) setRows([...rows, ...extra]);
  }

  const editable = EDITOR_ROLES.has(currentWorkspace?.role ?? "") && !forbidden;
  const draft: StorefrontCatalogSettings = {
    sidebar_enabled: sidebar,
    default_sort: sort,
    filters: rows.filter((r) => r.enabled).map((r) => r.filter),
  };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  useReportDirty(editable && dirty);

  const label = (f: CatalogFilter) => (f.key === "option" ? f.name : t[`filter_${f.key}`]);

  /** The quiet line under a filter: an option's name is the merchant's own word, whatever language the dashboard is in. */
  function note(f: CatalogFilter): string | null {
    if (f.key === "options") return t.filter_optionsHint;
    if (f.key !== "option" || !optionNames.data) return null;
    const used = optionNames.data.find((o) => o.name === f.name)?.productCount ?? 0;
    return used > 0 ? pluralOf(t, "optionUsed", used) : t.optionUnused;
  }

  // The shown filters keep the order they have in the store; the rest wait under them.
  const shown = rows.filter((r) => r.enabled);
  const hidden = rows.filter((r) => !r.enabled);

  /** Ticked, a filter goes last of the shown ones; unticked, first of the rest. */
  const toggle = (row: Row) => setRows([...shown.filter((r) => r !== row), { ...row, enabled: !row.enabled }, ...hidden.filter((r) => r !== row)]);

  function move(index: number, to: number) {
    if (to < 0 || to >= shown.length) return;
    const next = [...shown];
    const [row] = next.splice(index, 1);
    next.splice(to, 0, row);
    setRows([...next, ...hidden]);
  }

  function reset() {
    setSidebar(saved.sidebar_enabled);
    setSort(saved.default_sort);
    setRows(toRows(saved, names));
    setError(null);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const workspace = await apiClient.updateWorkspace(workspaceId, { settings: { storefront_catalog: draft } });
      const next = readSettings(workspace.settings?.storefront_catalog);
      setSaved(next);
      setRows(toRows(next, names));
      applySavedWorkspace(workspace);
      toast.success(t.saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
        reset();
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  const locked = !editable || saving;

  function filterRow(row: Row, index: number) {
    const name = label(row.filter);
    const line = note(row.filter);
    return (
      <li key={keyOf(row.filter)} className="flex items-center gap-1 border-t border-line ps-4 pe-2 first:border-t-0">
        <label className="flex min-h-13 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 text-sm text-ink">
          <input type="checkbox" className="size-4 shrink-0 accent-primary" checked={row.enabled} disabled={locked} onChange={() => toggle(row)} />
          <span className="min-w-0">
            <bdi className="font-medium">{name}</bdi>
            {line && <span className="block text-[13px] leading-5 text-ink-soft">{line}</span>}
          </span>
        </label>
        {row.enabled && (
          <>
            <button type="button" className={ARROW} aria-label={fmt(t.moveUp, { name })} disabled={locked || index === 0} onClick={() => move(index, index - 1)}>
              <IconArrowUp className="size-4" aria-hidden />
            </button>
            <button
              type="button"
              className={ARROW}
              aria-label={fmt(t.moveDown, { name })}
              disabled={locked || index === shown.length - 1}
              onClick={() => move(index, index + 1)}
            >
              <IconArrowDown className="size-4" aria-hidden />
            </button>
          </>
        )}
      </li>
    );
  }

  return (
    <div className="space-y-5">
      {!editable && <Alert>{t.readOnly}</Alert>}

      <SettingsGroup>
        <SettingsRow
          label={t.defaultSort}
          htmlFor={sortId}
          control={
            <Select id={sortId} value={sort} disabled={locked} onChange={(e) => setSort(e.target.value as CatalogDefaultSort)} className="h-11 w-full sm:min-w-64">
              {SORTS.map((key) => (
                <option key={key} value={key}>
                  {t[`sort_${key}`]}
                </option>
              ))}
            </Select>
          }
        />
        <SettingsSwitch label={t.sidebar} note={t.sidebarHint} checked={sidebar} disabled={locked} onChange={setSidebar} />
      </SettingsGroup>

      <SettingsGroup
        title={t.filters}
        description={t.filtersHint}
        footer={optionNames.data && optionNames.data.length === 0 ? t.noOptions : undefined}
        className={cn(!sidebar && "opacity-70")}
      >
        {/* One list, so a filter that is ticked moves without losing its row. */}
        <ul>
          {shown.map(filterRow)}
          {hidden.length > 0 && (
            <li key="not-shown" className="border-t border-line bg-paper-sunken px-4 py-2 text-[13px] font-medium text-ink-soft first:border-t-0">
              {t.notShown}
            </li>
          )}
          {hidden.map(filterRow)}
        </ul>
      </SettingsGroup>

      {error && <Alert variant="danger">{error}</Alert>}

      {editable && (
        <div className="flex flex-wrap justify-end gap-2">
          {dirty && (
            <Button variant="outline" className="min-h-11" disabled={saving} onClick={reset}>
              {t.reset}
            </Button>
          )}
          <Button className="min-h-11" disabled={saving || !dirty} onClick={() => void save()}>
            {saving ? t.saving : t.save}
          </Button>
        </div>
      )}
    </div>
  );
}
