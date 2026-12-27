import { useEffect, useState } from "react";
import { Button, Input, cn } from "@store-builder/ui";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { DataState } from "@/components/DataState";
import { Select } from "@/components/Select";

const STRINGS = {
  en: {
    search: "Search products",
    collection: "Collection",
    allCollections: "All collections",
    stock: "Stock",
    anyStock: "Any stock",
    inStock: "Can be sold",
    outOfStock: "Out of stock",
    noMatch: "No matching products.",
    picked: "{count} chosen",
    all: "Choose all shown",
    none: "Clear all shown",
    more: "These are the first {count}. Search or choose a collection to find the rest.",
  },
  ar: {
    search: "ابحث في المنتجات",
    collection: "المجموعة",
    allCollections: "كل المجموعات",
    stock: "المخزون",
    anyStock: "أي مخزون",
    inStock: "متاح للبيع",
    outOfStock: "نفد من المخزون",
    noMatch: "لا توجد منتجات مطابقة.",
    picked: "تم اختيار {count}",
    all: "اختيار كل الظاهر",
    none: "إلغاء كل الظاهر",
    more: "هذه أول {count}. ابحث أو اختر مجموعة لتصل إلى الباقي.",
  },
} satisfies Messages;

/** Typing settles for this long before the server is asked again (as in the product list). */
const DEBOUNCE_MS = 350;
const PAGE = 200;

/**
 * Products to tick, for whatever holds a set of them (a bundle, a collection).
 * The search, the collection and the stock are answered by the server, over the
 * whole catalogue; a product ticked under one filter stays ticked under the
 * next, because the ticks are the caller's (`selected`), not the list's.
 */
export function ProductChecklist({
  selected,
  onChange,
  disabled = false,
}: {
  /** Null while the caller still reads what is ticked. */
  selected: ReadonlySet<string> | null;
  onChange: (next: ReadonlySet<string>) => void;
  disabled?: boolean;
}) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const [search, setSearch] = useState("");
  const [q, setQ] = useState("");
  const [collectionId, setCollectionId] = useState("");
  const [stock, setStock] = useState<"" | "in" | "out">("");

  useEffect(() => {
    const timer = window.setTimeout(() => setQ(search.trim()), DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [search]);

  const collections = useAsync(() => apiClient.listCollections(workspaceId).catch(() => []), [workspaceId]);
  const data = useAsync(
    () =>
      apiClient.listProducts(workspaceId, {
        status: ["draft", "active"],
        limit: PAGE,
        ...(q ? { q } : {}),
        ...(collectionId ? { collectionId } : {}),
        ...(stock ? { stock } : {}),
      }),
    [workspaceId, q, collectionId, stock]
  );

  const shown = data.data?.products ?? [];
  const groups = Array.isArray(collections.data) ? collections.data : [];
  const allShown = selected !== null && shown.length > 0 && shown.every((p) => selected.has(p.id));

  function toggle(id: string) {
    const next = new Set(selected ?? []);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onChange(next);
  }

  function toggleShown() {
    const ids = shown.map((p) => p.id);
    onChange(new Set(allShown ? [...(selected ?? [])].filter((id) => !ids.includes(id)) : [...(selected ?? []), ...ids]));
  }

  return (
    // Looking for a product is not an edit: closing after a search alone asks nothing.
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2" onInput={(e) => e.stopPropagation()} onChange={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Input type="search" aria-label={t.search} placeholder={t.search} value={search} onChange={(e) => setSearch(e.target.value)} className="min-h-11 min-w-0 flex-1" />
          {selected && selected.size > 0 && <span className="shrink-0 text-xs text-ink-soft tabular-nums">{fmt(t.picked, { count: selected.size })}</span>}
        </div>
        {groups.length > 0 && (
          <Select aria-label={t.collection} value={collectionId} onChange={(e) => setCollectionId(e.target.value)} className="min-h-11">
            <option value="">{t.allCollections}</option>
            {groups.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        )}
        <Select aria-label={t.stock} value={stock} onChange={(e) => setStock(e.target.value as "" | "in" | "out")} className={cn("min-h-11", groups.length === 0 && "sm:col-span-2")}>
          <option value="">{t.anyStock}</option>
          <option value="in">{t.inStock}</option>
          <option value="out">{t.outOfStock}</option>
        </Select>
      </div>
      {selected && shown.length > 1 && (
        <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={disabled} onClick={toggleShown}>
          {allShown ? t.none : t.all}
        </Button>
      )}
      <DataState loading={data.loading} error={data.error} onRetry={() => data.refresh()} empty={shown.length === 0} emptyMessage={t.noMatch}>
        <ul className="zimos-offer-checklist max-h-80 divide-y divide-line overflow-y-auto overscroll-contain rounded-[0.875rem] bg-paper-raised ring-1 ring-line">
          {shown.map((product) => (
            <li key={product.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm text-ink transition-[background-color] duration-[var(--dur-fade)] hover:bg-wash/4 motion-reduce:transition-none">
                <input
                  type="checkbox"
                  className="size-5 shrink-0 cursor-pointer accent-primary"
                  checked={selected?.has(product.id) ?? false}
                  disabled={disabled || selected === null}
                  onChange={() => toggle(product.id)}
                />
                <span className="min-w-0 truncate">
                  <bdi>{product.name}</bdi>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </DataState>
      {data.data?.nextCursor && <p className="text-sm text-ink-soft">{fmt(t.more, { count: shown.length })}</p>}
    </div>
  );
}
