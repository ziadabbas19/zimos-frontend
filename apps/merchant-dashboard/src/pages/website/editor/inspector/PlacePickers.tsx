import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { Field } from "@/components/Field";
import { Select } from "@/components/Select";
import { useEditorLocale } from "../editorUi";
import { collectionHref, collectionOf } from "../storeShell";
import { emptyCollections, loadCollections } from "../storePlaces";
import { useInspectorEnv } from "./env";
import { inspectorUi } from "./strings";

/**
 * Picking a page or a collection by its name, where a merchant used to write
 * an address (a slide's button, a banner) or a collection's slug (a product
 * band). What is stored stays what it was. While the collections are not
 * there — still loading, or the API refused — the typed field does the job.
 */

function useCollections() {
  const workspaceId = useWorkspaceId();
  const { data } = useAsync(() => loadCollections(workspaceId), [workspaceId]);
  const empty = emptyCollections(data ?? []);
  // The ready-made ones a template brought and nobody filled come after the merchant's own.
  const collections = [...(data ?? [])].sort((a, b) => Number(empty.has(a.id)) - Number(empty.has(b.id)));
  return { collections, empty, ready: Boolean(data) };
}

/** Beside a link's address: the site's pages and the store's collections, one choice fills it in. */
export function LinkPlaceSelect({ href, onPick }: { href: string; onPick: (href: string) => void }) {
  const t = inspectorUi(useEditorLocale());
  const { pages = [] } = useInspectorEnv();
  const { collections, empty } = useCollections();
  if (pages.length + collections.length === 0) return null;
  const linked = collectionOf(href.trim());
  const collection = linked ? collections.find((c) => c.slug === linked || c.id === linked) : undefined;
  const picked = collection ? collectionHref(collection.slug) : pages.some((page) => page.path === href.trim()) ? href.trim() : "";
  return (
    <Select aria-label={t.placePick} value={picked} onChange={(e) => e.target.value && onPick(e.target.value)}>
      <option value="">{t.placePick}</option>
      {pages.length > 0 && (
        <optgroup label={t.placePages}>
          {pages.map((page) => (
            <option key={page.path} value={page.path}>
              {page.title}
            </option>
          ))}
        </optgroup>
      )}
      {collections.length > 0 && (
        <optgroup label={t.placeCollections}>
          {collections.map((c) => (
            <option key={c.id} value={collectionHref(c.slug)}>
              {empty.has(c.id) ? t.placeEmpty(c.name) : c.name}
            </option>
          ))}
        </optgroup>
      )}
    </Select>
  );
}

/** Whether a field holds a collection's address name, written by hand until now. */
export const isCollectionSlugKey = (key: string, kind: string) => key === "collection" && kind === "text";

/** A product band's collection, by name; stores the slug. */
export function CollectionSlugField({
  label,
  value,
  onChange,
  standIn = false,
}: {
  label: string;
  value: string;
  onChange: (slug: string) => void;
  /** The band shows the products on offer, and this collection only when none runs: a missing one hides nothing yet. */
  standIn?: boolean;
}) {
  const t = inspectorUi(useEditorLocale());
  const { collections, empty, ready } = useCollections();
  // A template's collection the store does not have: kept, and said.
  const known = !value || collections.some((c) => c.slug === value || c.id === value);
  return (
    <Field label={label} notice={ready && !known && !standIn ? t.placeMissing : undefined}>
      {({ id }) => (
        <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
          <option value="">{t.placeNewest}</option>
          {!known && <option value={value}>{ready ? t.placeGone(value) : value}</option>}
          {collections.map((c) => (
            <option key={c.id} value={c.id === value ? c.id : c.slug}>
              {empty.has(c.id) ? t.placeEmpty(c.name) : c.name}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}
