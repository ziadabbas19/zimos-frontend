import { useEffect, useState, type ReactNode } from "react";
import { IconButton } from "@/components/IconButton";
import { Link, useSearchParams } from "react-router-dom";
import { IconDashboard, IconDelete, IconEdit, IconEye, IconListView, IconPlus, IconProducts } from "@/components/icons";
import { Button, Card, cn } from "@store-builder/ui";
import { isSampleProduct, type CatalogProductFilters, type Product, type ProductStatus } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useCursorList } from "@/lib/useCursorList";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatDate, formatMoneyRange, formatProductCode, parseMoney } from "@/lib/format";
import { STOREFRONT_URL } from "@/lib/storefrontUrl";
import { useProductFilters } from "./components/ProductFilterBar";
import { primaryImage } from "@/lib/media";
import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { DataTable, type Column } from "@/components/DataTable";
import { ListSheet, ListSkeleton } from "@/components/list";
import { FilterTabs } from "@/components/FilterTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { ProductImage } from "@/components/ProductImage";
import { LoadMore } from "@/components/LoadMore";
import { RowMenu } from "@/components/RowMenu";
import { useToast } from "@/components/Toast";
import { useCatalogLabels } from "./catalogLabels";
import { ProductKpis } from "./components/ProductKpis";
import { ProductRemoveDialog } from "./components/ProductRemoveDialog";
import {
  DuplicateProductButton,
  ProductTransferButton,
  ProductBulkBar,
  SelectAllCheckbox,
  SelectRowCheckbox,
  useProductSelection,
  type ProductSelection,
} from "./components/ProductListBulk";
import { PREORDERS_ENABLED, SHOPPER_ACCOUNTS_ENABLED, STOCK_ALERTS_ENABLED } from "@/lib/features";
import { PreorderBadge } from "./components/PreorderBadge";
import { SampleBadge, SampleProductsNotice } from "./components/SampleProducts";
import { WaitingRestockCard } from "./components/WaitingRestockCard";
import { MostWishedCard } from "./components/MostWishedCard";

const STRINGS = {
  en: {
    title: "Products",
    newProduct: "New product",
    filterLabel: "Filter products by status",
    tabAll: "All",
    tabActive: "Active",
    tabDraft: "Draft",
    tabArchived: "Archived",
    listView: "List view",
    gridView: "Grid view",
    insights: "What your shoppers are telling you",
    emptyAll: "No products yet",
    emptyAllHint: "Add one, or import them from a file.",
    addFirst: "Add your first product",
    emptyActive: "No active products.",
    emptyDraft: "No draft products.",
    emptyArchived: "No archived products.",
    emptyFilter: "No products match your filter.",
    colProduct: "Product",
    colStatus: "Status",
    colPrice: "Price range",
    colStock: "Stock",
    colCreated: "Created",
    notTracked: "Not tracked",
    preview: "Preview",
    previewHint: "Open it in your store",
    colActions: "Actions",
    more: "More for “{name}”",
    lowStock: "Low",
    soldOut: "Sold out",
    noVariants: "No variants",
    stock: "{total} in stock · {count} variants",
    stockOne: "{total} in stock · 1 variant",
    noDescription: "No description",
    codeName: "Name is a code",
    wordsHint: "Shoppers and Google read the name and the description. Tick products to write several at once.",
    noWeight: "No weight",
    noWeightHint: "A variant has no weight. Shipping uses your default item weight for it.",
    edit: "Edit",
    delete: "Delete",
    restore: "Restore",
    restoring: "Restoring…",
    restoreHint: "Restores the product as a draft",
    deletePermanently: "Delete permanently",
    restoredToast: "“{name}” restored as a draft. Set it to Active when it's ready to sell.",
  },
  ar: {
    title: "المنتجات",
    newProduct: "منتج جديد",
    filterLabel: "تصفية المنتجات حسب الحالة",
    tabAll: "الكل",
    tabActive: "نشط",
    tabDraft: "مسودة",
    tabArchived: "المؤرشف",
    listView: "عرض القائمة",
    gridView: "عرض الشبكة",
    insights: "ما يخبرك به عملاؤك",
    emptyAll: "لا توجد منتجات بعد",
    emptyAllHint: "أضف منتجًا، أو استوردها من ملف.",
    addFirst: "أضف أول منتج",
    emptyActive: "لا توجد منتجات نشطة.",
    emptyDraft: "لا توجد منتجات في المسودة.",
    emptyArchived: "لا توجد منتجات مؤرشفة.",
    emptyFilter: "لا توجد منتجات مطابقة للبحث.",
    colProduct: "المنتج",
    colStatus: "الحالة",
    colPrice: "نطاق السعر",
    colStock: "المخزون",
    colCreated: "تاريخ الإنشاء",
    notTracked: "غير متتبع",
    preview: "معاينة",
    previewHint: "افتحه في متجرك",
    colActions: "إجراءات",
    more: "المزيد لـ “{name}”",
    lowStock: "أوشك على النفاد",
    soldOut: "نفد المخزون",
    noVariants: "بدون متغيرات",
    stock: "المخزون: {total} · المتغيرات: {count}",
    stockOne: "المخزون: {total} · متغير واحد",
    noDescription: "بدون وصف",
    codeName: "الاسم كود",
    wordsHint: "العميل وجوجل يقرآن الاسم والوصف. حدّد أكثر من منتج لكتابتها معًا.",
    noWeight: "بدون وزن",
    noWeightHint: "يوجد متغير بدون وزن. الشحن يستخدم الوزن الافتراضي للمنتج بدلًا منه.",
    edit: "تعديل",
    delete: "حذف",
    restore: "استعادة",
    restoring: "جارٍ الاستعادة…",
    restoreHint: "يستعيد المنتج كمسودة",
    deletePermanently: "حذف نهائي",
    restoredToast: "تمت استعادة “{name}” كمسودة. اجعله نشطًا عندما يكون جاهزًا للبيع.",
  },
} satisfies Messages;

type Strings = (typeof STRINGS)["en"];

/** "all" is every product that can still sell or be finished: archived ones have their own tab. */
type Tab = "all" | "active" | "draft" | "archived";

const TAB_STATUS: Record<Tab, ProductStatus | ProductStatus[]> = {
  all: ["draft", "active"],
  active: "active",
  draft: "draft",
  archived: "archived",
};

type CatalogView = "list" | "grid";
const VIEW_KEY = "sb.catalogView";

function readView(): CatalogView {
  try {
    return localStorage.getItem(VIEW_KEY) === "grid" ? "grid" : "list";
  } catch {
    return "list";
  }
}

function priceRange(product: Product): string {
  const variants = product.variants ?? [];
  if (variants.length === 0) return "—";
  const prices = variants.map((v) => parseMoney(v.priceAmount));
  return formatMoneyRange(Math.min(...prices), Math.max(...prices), variants[0].currency);
}

/** A live physical product with an active variant that has no weight set. */
function missingWeight(product: Product): boolean {
  if (product.productType !== "physical" || product.status === "archived") return false;
  return (product.variants ?? []).some((v) => v.status === "active" && v.weightGrams === null);
}

function NoWeightBadge({ product, t }: { product: Product; t: Strings }) {
  if (isSampleProduct(product) || !missingWeight(product)) return null;
  return <StatusBadge value="no_weight" tone="warning" text={t.noWeight} className="ms-1.5" />;
}

/** "NR-1042", "IMG_2231", "120": what a supplier or a camera called it, not a name a shopper can read. */
export function looksLikeCode(name: string): boolean {
  const text = name.trim();
  return /\d/.test(text) && !/[\p{L}]{4,}/u.test(text) && !/\s\p{L}{2,}/u.test(text);
}

/** On sale with nothing written for the shopper to read. A draft is still being made, so it says nothing. */
function MissingWordsBadge({ product, t }: { product: Product; t: Strings }) {
  if (product.status !== "active" || isSampleProduct(product)) return null;
  const text = looksLikeCode(product.name) ? t.codeName : (product.description ?? "").trim() === "" ? t.noDescription : null;
  if (!text) return null;
  return (
    <span title={t.wordsHint}>
      <StatusBadge value="missing_words" tone="warning" text={text} className="ms-1.5" />
    </span>
  );
}

function stockSummary(product: Product, t: Strings): string {
  // Digital products and services have no stock to count.
  if (product.productType === "digital" || product.productType === "service") return t.notTracked;
  const variants = product.variants ?? [];
  if (variants.length === 0) return t.noVariants;
  const total = variants.reduce((sum, v) => sum + v.stockOnHand, 0);
  return fmt(variants.length === 1 ? t.stockOne : t.stock, { total, count: variants.length });
}

/** At or under this many units left the list says so: the number the products report uses when a variant has none of its own. */
const LOW_STOCK = 5;

/** The product's stock, coloured when it is running out or gone; a variant that sells past its stock never runs out. */
function StockCell({ product, t }: { product: Product; t: Strings }) {
  const words = stockSummary(product, t);
  const variants = (product.variants ?? []).filter((v) => v.status === "active");
  const counted = product.productType === "physical" && product.status !== "archived" && variants.length > 0 && variants.every((v) => !v.allowOverselling);
  const left = variants.reduce((sum, v) => sum + v.stockOnHand, 0);
  if (!counted || left > LOW_STOCK) return <>{words}</>;
  const out = left <= 0;
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span className={cn("font-medium", out ? "text-danger" : "text-accent-dark")}>{words}</span>
      <StatusBadge value={out ? "out" : "low"} tone={out ? "danger" : "warning"} text={out ? t.soldOut : t.lowStock} />
    </span>
  );
}

export function CatalogProductsPage() {
  const t = useT(STRINGS);
  const labels = useCatalogLabels();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [asked] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => (asked.get("tab") === "active" ? "active" : "all"));
  // Server-side search and filters (components/ProductFilterBar.tsx).
  const filters = useProductFilters();
  const [view, setView] = useState<CatalogView>(readView);
  const [toRemove, setToRemove] = useState<Product | null>(null);
  // The tab and filters the list shows: the count and "all N" of the bulk bar follow them.
  const listFilters = { status: TAB_STATUS[tab], ...filters.params } as CatalogProductFilters;
  const listKey = `${tab}|${filters.key}`;
  // Rows ticked for bulk edit and delete (list view), or "all N" of them.
  const selection = useProductSelection(listKey);
  // Rows with a restore in flight, so a second click can't send it twice.
  const [restoring, setRestoring] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* private mode — non-fatal */
    }
  }, [view]);

  const list = useCursorList<Product>(
    (cursor) =>
      apiClient
        .listProducts(workspaceId, { status: TAB_STATUS[tab], cursor, limit: 50, ...filters.params })
        .then((r) => ({ items: r.products, nextCursor: r.nextCursor })),
    [workspaceId, tab, filters.key]
  );

  // The numbers over the list are read apart from its rows, so a change here has them read again too.
  const [changes, setChanges] = useState(0);
  const reload = () => {
    list.reload();
    setChanges((n) => n + 1);
  };

  const filtered = list.items;
  const narrowedByFilter = Object.keys(filters.params).length > 0;
  // Nothing in the store at all, not a tab or a filter that holds nothing.
  const firstProduct = tab === "all" && !narrowedByFilter && !list.loading && !list.error && filtered.length === 0;

  async function restore(product: Product) {
    if (restoring.has(product.id)) return;
    setRestoring((prev) => new Set(prev).add(product.id));
    try {
      await apiClient.restoreProduct(workspaceId, product.id);
      toast.success(fmt(t.restoredToast, { name: product.name }));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setRestoring((prev) => {
        const next = new Set(prev);
        next.delete(product.id);
        return next;
      });
      // Either way the row's real state is worth re-reading: a
      // PRODUCT_NOT_ARCHIVED means someone else already moved it.
      reload();
    }
  }

  const tabs = [
    { value: "all" as const, label: t.tabAll },
    { value: "active" as const, label: t.tabActive },
    { value: "draft" as const, label: t.tabDraft },
    { value: "archived" as const, label: t.tabArchived },
  ];

  const emptyByTab: Record<Tab, string> = {
    all: t.emptyAll,
    active: t.emptyActive,
    draft: t.emptyDraft,
    archived: t.emptyArchived,
  };

  function renderActions(product: Product) {
    const busy = restoring.has(product.id);
    return (
      <>
        <IconButton icon={IconEdit} label={t.edit} to={`/catalog/${product.id}`} />
        {product.status !== "archived" && (
          <IconButton icon={IconEye} label={t.preview} href={`${STOREFRONT_URL}/store/${workspaceId}/products/${product.slug}`} title={t.previewHint} />
        )}
        <DuplicateProductButton product={product} />
        {product.status === "archived" ? (
          <>
            <Button
              size="sm"
              variant="ghost"
              title={t.restoreHint}
              disabled={busy}
              onClick={() => restore(product)}
            >
              {busy ? t.restoring : t.restore}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="text-danger hover:bg-danger-soft"
              disabled={busy}
              onClick={() => setToRemove(product)}
            >
              {t.deletePermanently}
            </Button>
          </>
        ) : (
          // Away from Edit, one press further: a slip of the finger does not reach it.
          <RowMenu
            label={fmt(t.more, { name: product.name })}
            items={[{ id: "delete", label: t.delete, icon: IconDelete, destructive: true, onSelect: () => setToRemove(product) }]}
          />
        )}
      </>
    );
  }

  const rowProps = { products: filtered, t, statusLabel: labels.status, renderActions, selection };

  return (
    <div className="max-w-6xl">
      <PageHeader
        title={t.title}
        actions={
          <>
            <ProductTransferButton onImported={reload} />
            <Button asChild>
              <Link to="/catalog/new">
                <IconPlus className="size-4" aria-hidden />
                {t.newProduct}
              </Link>
            </Button>
          </>
        }
      />

      <SampleProductsNotice products={filtered} onRemoved={reload} />

      {/* The numbers count every status; the tabs under them sort the rows. */}
      <ProductKpis workspaceId={workspaceId} filters={filters.params as CatalogProductFilters} filtersKey={`${filters.key}#${changes}`} />

      <div className="mb-4">
        <FilterTabs tabs={tabs} value={tab} onChange={setTab} label={t.filterLabel} />
      </div>

      {/* What shoppers are waiting for and wishing for (lib/features): one slim row, gone when neither has anything to say. */}
      {(STOCK_ALERTS_ENABLED || SHOPPER_ACCOUNTS_ENABLED) && (
        <div
          role="group"
          aria-label={t.insights}
          data-slot="catalog-insights"
          className="flex items-center gap-2 overflow-x-auto overscroll-x-contain py-1 [scrollbar-width:none] empty:hidden max-sm:-mx-4 max-sm:px-4 sm:flex-wrap sm:overflow-visible [&::-webkit-scrollbar]:hidden"
        >
          {STOCK_ALERTS_ENABLED && <WaitingRestockCard />}
          {SHOPPER_ACCOUNTS_ENABLED && <MostWishedCard />}
        </div>
      )}

      <ProductBulkBar
        selection={selection}
        onDone={reload}
        products={filtered}
        hasMore={list.hasMore}
        filters={listFilters}
        filtersKey={listKey}
        narrowed={tab !== "all" || narrowedByFilter}
        archivedTab={tab === "archived"}
      />

      {/* The search and its rows in one card, as on every list. */}
      <ListSheet
        tools={
          filters.bar(
            <div className="flex h-11 items-center gap-1 rounded-[var(--radius)] pointer-fine:h-10 border border-line bg-paper-raised p-1">
              <button
                onClick={() => setView("list")}
                aria-label={t.listView}
                aria-pressed={view === "list"}
                className={cn(
                  "cursor-pointer rounded-[0.5625rem] p-2 transition-colors",
                  view === "list" ? "bg-primary-soft text-primary-dark dark:text-primary" : "text-ink-soft hover:text-ink"
                )}
              >
                <IconListView className="size-4" aria-hidden />
              </button>
              <button
                onClick={() => setView("grid")}
                aria-label={t.gridView}
                aria-pressed={view === "grid"}
                className={cn(
                  "cursor-pointer rounded-[0.5625rem] p-2 transition-colors",
                  view === "grid" ? "bg-primary-soft text-primary-dark dark:text-primary" : "text-ink-soft hover:text-ink"
                )}
              >
                <IconDashboard className="size-4" aria-hidden />
              </button>
            </div>
          )
        }
      >
        <DataState
          skeleton={view === "list" ? <ListSkeleton /> : undefined}
          loading={list.loading}
          error={list.items.length ? null : list.error}
          empty={filtered.length === 0 && !firstProduct}
          emptyMessage={narrowedByFilter ? t.emptyFilter : emptyByTab[tab]}
          onRetry={list.reload}
        >
          {firstProduct ? (
            <EmptyState
              icon={<IconProducts aria-hidden />}
              title={t.emptyAll}
              description={t.emptyAllHint}
              action={
                <Button asChild>
                  <Link to="/catalog/new">{t.addFirst}</Link>
                </Button>
              }
            />
          ) : view === "list" ? (
            <ProductTable {...rowProps} />
          ) : (
            <div className="p-3">
              <ProductGrid {...rowProps} />
            </div>
          )}
          <div className="pb-3 empty:hidden">
            <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
          </div>
        </DataState>
      </ListSheet>

      {toRemove && (
        <ProductRemoveDialog
          key={toRemove.id}
          product={toRemove}
          onClose={() => setToRemove(null)}
          onDone={() => {
            setToRemove(null);
            reload();
          }}
        />
      )}

      {Boolean(list.error) && list.items.length > 0 && (
        <p className="mt-2 text-xs text-danger">{errorMessage(list.error)}</p>
      )}
    </div>
  );
}

interface RowsProps {
  products: Product[];
  t: Strings;
  statusLabel: (status: ProductStatus) => string;
  renderActions: (product: Product) => ReactNode;
  selection: ProductSelection;
}

function ProductTable({ products, t, statusLabel, renderActions, selection }: RowsProps) {
  const columns: Column<Product>[] = [
    {
      key: "tick",
      header: <SelectAllCheckbox selection={selection} products={products} />,
      tick: true,
      headerClassName: "w-10 ps-4",
      className: "ps-4",
      cell: (product) => <SelectRowCheckbox selection={selection} product={product} />,
    },
    {
      key: "product",
      header: t.colProduct,
      cell: (product) => (
        <div className="flex items-center gap-3">
          <ProductImage media={primaryImage(product)} alt={product.name} className="size-10 shrink-0 rounded-[0.5625rem]" size={40} />
          <div className="min-w-0">
            <Link to={`/catalog/${product.id}`} className="font-medium text-ink hover:text-primary">
              {product.name}
            </Link>
            <div className="text-xs text-ink-soft">
              {formatProductCode(product.productCode) && <>{formatProductCode(product.productCode)} · </>}
              {product.slug}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: t.colStatus,
      cell: (product) => (
        <span className="inline-flex flex-wrap items-center gap-y-1" title={missingWeight(product) ? t.noWeightHint : undefined}>
          <StatusBadge value={product.status} text={statusLabel(product.status)} />
          <NoWeightBadge product={product} t={t} />
          <MissingWordsBadge product={product} t={t} />
          <SampleBadge product={product} className="ms-1.5" />
          {PREORDERS_ENABLED && <PreorderBadge product={product} className="ms-1.5" />}
        </span>
      ),
    },
    { key: "price", header: t.colPrice, className: "text-ink-soft", cell: (product) => priceRange(product) },
    { key: "stock", header: t.colStock, className: "whitespace-nowrap text-ink-soft", cell: (product) => <StockCell product={product} t={t} /> },
    {
      key: "created",
      header: t.colCreated,
      className: "whitespace-nowrap text-ink-soft",
      phoneHidden: true,
      cell: (product) => formatDate(product.createdAt),
    },
    {
      key: "actions",
      header: <span className="sr-only">{t.colActions}</span>,
      align: "end",
      className: "whitespace-nowrap",
      cell: renderActions,
    },
  ];
  return (
    <Card className="p-0">
      <DataTable columns={columns} rows={products} rowKey={(product) => product.id} minWidth="820px" />
    </Card>
  );
}

function ProductGrid({ products, t, statusLabel, renderActions }: RowsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => (
        <div
          key={product.id}
          className="flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised transition-colors hover:border-primary"
        >
          <Link to={`/catalog/${product.id}`} className="block">
            <ProductImage
              media={primaryImage(product)}
              alt={product.name}
              className="aspect-[4/3] w-full rounded-none border-0"
              iconClassName="size-8"
            />
          </Link>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <Link
                  to={`/catalog/${product.id}`}
                  className="font-medium text-ink hover:text-primary"
                >
                  {product.name}
                </Link>
                {formatProductCode(product.productCode) && (
                  <span className="ms-1.5 text-xs text-ink-soft">
                    · {formatProductCode(product.productCode)}
                  </span>
                )}
              </div>
              <span className="flex shrink-0 flex-col items-end gap-1" title={missingWeight(product) ? t.noWeightHint : undefined}>
                <StatusBadge value={product.status} text={statusLabel(product.status)} />
                <NoWeightBadge product={product} t={t} />
                <MissingWordsBadge product={product} t={t} />
                <SampleBadge product={product} className="ms-1.5" />
                {PREORDERS_ENABLED && <PreorderBadge product={product} className="ms-1.5" />}
              </span>
            </div>
            <div className="mt-auto space-y-0.5 text-sm text-ink-soft">
              <div>{priceRange(product)}</div>
              <div className="text-xs">
                <StockCell product={product} t={t} />
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-1">{renderActions(product)}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
