import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@store-builder/ui";
import type { ProductListParams } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { FilterChoice, FilterGroup, FilterSheet, ListToolbar } from "@/components/list";
import { Select } from "@/components/Select";

const STRINGS = {
  en: {
    search: "Search all products by name",
    sku: "SKU",
    collection: "Collection",
    allCollections: "All collections",
    type: "Type",
    allTypes: "All types",
    physical: "Physical",
    digital: "Digital",
    service: "Service",
    stock: "Stock",
    anyStock: "Any stock",
    inStock: "Can be sold",
    outOfStock: "Out of stock",
    show: "Show products",
  },
  ar: {
    search: "ابحث في كل المنتجات بالاسم",
    sku: "SKU",
    collection: "المجموعة",
    allCollections: "كل المجموعات",
    type: "النوع",
    allTypes: "كل الأنواع",
    physical: "منتج ملموس",
    digital: "منتج رقمي",
    service: "خدمة",
    stock: "المخزون",
    anyStock: "أي مخزون",
    inStock: "متاح للبيع",
    outOfStock: "نفد من المخزون",
    show: "عرض المنتجات",
  },
} satisfies Messages;

type Filters = { q: string; sku: string; collectionId: string; productType: string; stock: string };
const EMPTY: Filters = { q: "", sku: "", collectionId: "", productType: "", stock: "" };

/** Typing settles for this long before the server is asked again. */
const DEBOUNCE_MS = 350;

/**
 * The product list's filters, answered by the server (GET /catalog/products:
 * q, sku, collectionId, productType, stock) so they search the whole catalog,
 * not only the page that is loaded. `key` changes when the list must reload.
 * The search is always in sight; the rest is behind the one Filters button.
 */
export function useProductFilters() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const collections = useAsync(() => apiClient.listCollections(workspaceId).catch(() => []), [workspaceId]);
  // `?stock=out` opens the list on what ran out (Home's "Needs you today").
  const [asked] = useSearchParams();
  const [first] = useState<Filters>(() => ({ ...EMPTY, stock: asked.get("stock") === "out" ? "out" : "" }));
  const [draft, setDraft] = useState(first);
  const [applied, setApplied] = useState(first);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setApplied(draft), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [draft]);

  const set = (patch: Partial<Filters>) => setDraft((prev) => ({ ...prev, ...patch }));
  // The search has its own field in the row, so it is not one of the filters the button counts.
  const count = [draft.sku.trim(), draft.collectionId, draft.productType, draft.stock].filter(Boolean).length;

  const params = useMemo(() => {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(applied)) if (value.trim()) out[key] = value.trim();
    return out as Partial<ProductListParams>;
  }, [applied]);

  const list = Array.isArray(collections.data) ? (collections.data as { id: string; name: string }[]) : [];

  /** The row over the list; the page adds its own controls (the view switch) at the end of it. */
  const bar = (children?: ReactNode) => (
    <>
      <ListToolbar
        search={{ value: draft.q, onChange: (q) => set({ q }), placeholder: t.search, label: t.search }}
        filters={{ count, onOpen: () => setOpen(true) }}
      >
        {children}
      </ListToolbar>
      <FilterSheet
        open={open}
        onOpenChange={setOpen}
        activeCount={count}
        onReset={() => setDraft((prev) => ({ ...EMPTY, q: prev.q }))}
        applyLabel={t.show}
      >
        <FilterGroup label={t.type}>
          <FilterChoice
            label={t.type}
            value={draft.productType}
            onChange={(next) => set({ productType: next ?? "" })}
            options={[
              { value: "", label: t.allTypes },
              { value: "physical", label: t.physical },
              { value: "digital", label: t.digital },
              { value: "service", label: t.service },
            ]}
          />
        </FilterGroup>
        <FilterGroup label={t.stock}>
          <FilterChoice
            label={t.stock}
            value={draft.stock}
            onChange={(next) => set({ stock: next ?? "" })}
            options={[
              { value: "", label: t.anyStock },
              { value: "in", label: t.inStock },
              { value: "out", label: t.outOfStock },
            ]}
          />
        </FilterGroup>
        {list.length > 0 && (
          <FilterGroup label={t.collection}>
            <Select aria-label={t.collection} value={draft.collectionId} onChange={(e) => set({ collectionId: e.target.value })} className="min-h-11">
              <option value="">{t.allCollections}</option>
              {list.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </FilterGroup>
        )}
        <FilterGroup label={t.sku}>
          <Input aria-label={t.sku} dir="ltr" value={draft.sku} onChange={(e) => set({ sku: e.target.value })} className="min-h-11" />
        </FilterGroup>
      </FilterSheet>
    </>
  );

  return { params, key: JSON.stringify(params), bar };
}
