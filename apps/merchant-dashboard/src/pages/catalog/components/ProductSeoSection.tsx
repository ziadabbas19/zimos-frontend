import { useRef, useState, type FormEvent } from "react";
import { Alert } from "@store-builder/ui";
import type { Product } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { URL_REDIRECTS_ENABLED } from "@/lib/features";
import { storeHost } from "@/lib/storeAddress";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Field, TextField } from "@/components/Field";
import { Textarea } from "@/components/Textarea";
import { useToast } from "@/components/Toast";
import { IconSearch } from "@/components/icons";
import { ProductPageCard } from "./ProductPageCard";
import { SectionSaveBar } from "../product/saveQueue";

const STRINGS = {
  en: {
    title: "Search engines and sharing",
    description: "How this product appears on Google and when its link is shared. Empty fields use the product's name, description and first image.",
    seoTitle: "Page title",
    seoDescription: "Description",
    slug: "Product address",
    // Only a store that keeps redirects (STORE_FEATURES url_redirects) sends the old address on.
    slugHint: URL_REDIRECTS_ENABLED
      ? "Small English letters, numbers and dashes. The old address keeps working and leads here."
      : "Small English letters, numbers and dashes. Links shared with the old address stop working.",
    image: "Sharing image (link)",
    imageHint: "Shown when the link is shared on WhatsApp or Facebook. 1200×630 works best.",
    noindex: "Hide from search engines",
    noindexHint: "Google won't list this page and it leaves the sitemap; the link still works.",
    count: "{n} / {max}",
    preview: "Google preview",
    saved: "Search settings saved.",
  },
  ar: {
    title: "محركات البحث والمشاركة",
    description: "كيف يظهر المنتج في جوجل وعند مشاركة رابطه. الحقول الفارغة تستخدم اسم المنتج ووصفه وأول صورة.",
    seoTitle: "عنوان الصفحة",
    seoDescription: "الوصف",
    slug: "عنوان المنتج في الرابط",
    slugHint: URL_REDIRECTS_ENABLED
      ? "حروف إنجليزية صغيرة وأرقام وشرطات. يبقى العنوان القديم يعمل وينقل إلى هنا."
      : "حروف إنجليزية صغيرة وأرقام وشرطات. الروابط المنشورة بالعنوان القديم ستتوقف عن العمل.",
    image: "صورة المشاركة (رابط)",
    imageHint: "تظهر عند مشاركة الرابط على واتساب أو فيسبوك. المقاس الأفضل 1200×630.",
    noindex: "إخفاء من محركات البحث",
    noindexHint: "لن يعرض جوجل هذه الصفحة وستُزال من خريطة الموقع، ويبقى الرابط يعمل.",
    count: "{n} / {max}",
    preview: "معاينة جوجل",
    saved: "تم حفظ إعدادات البحث.",
  },
} satisfies Messages;

type Seo = { title: string; description: string; imageUrl: string; noindex: boolean };
const TITLE_MAX = 70;
const DESCRIPTION_MAX = 160;
const str = (v: unknown) => (typeof v === "string" ? v : "");

/** The product's SEO (product.seo): read by the storefront's page metadata and sitemap. */
export function ProductSeoSection({ product, onChanged }: { product: Product; onChanged: () => void | Promise<void> }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const stored = (product.seo ?? {}) as Record<string, unknown>;
  const saved: Seo = {
    title: str(stored.title),
    description: str(stored.description),
    imageUrl: str(stored.imageUrl),
    noindex: stored.noindex === true,
  };
  const [seo, setSeo] = useState(saved);
  const [slug, setSlug] = useState(product.slug);
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty =
    (slug !== "" && slug !== product.slug) ||
    seo.noindex !== saved.noindex ||
    (["title", "description", "imageUrl"] as const).some((key) => seo[key].trim() !== saved[key].trim());
  const set = (patch: Partial<Seo>) => setSeo((prev) => ({ ...prev, ...patch }));
  const shownTitle = seo.title.trim() || product.name;
  const shownDescription = seo.description.trim() || (product.description ?? "").replace(/\s+/g, " ").slice(0, DESCRIPTION_MAX);
  const url = `${currentWorkspace?.slug ? storeHost(currentWorkspace.slug) : ""}/products/${slug || product.slug}`;

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !dirty) return;
    setBusy(true);
    setError(null);
    try {
      const next = await apiClient.updateProduct(workspaceId, product.id, {
        ...(slug && slug !== product.slug ? { slug } : {}),
        // Keys this form doesn't edit stay as they were.
        seo: { ...stored, title: seo.title.trim(), description: seo.description.trim(), imageUrl: seo.imageUrl.trim(), noindex: seo.noindex },
      });
      setSlug(next.slug);
      toast.success(t.saved);
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProductPageCard title={t.title} description={t.description} icon={IconSearch}>
      <div className="space-y-4">
        <div className="rounded-lg border border-line bg-paper p-3" aria-label={t.preview}>
          <p className="text-xs text-ink-soft">{t.preview}</p>
          <p dir="ltr" className="mt-1 truncate text-xs text-success">
            {url}
          </p>
          <p dir="auto" className="truncate text-base text-primary">
            {shownTitle}
          </p>
          <p dir="auto" className="line-clamp-2 text-sm text-ink-soft">
            {shownDescription}
          </p>
        </div>
        <form ref={form} onSubmit={save} className="space-y-4">
          <TextField
            label={t.seoTitle}
            placeholder={product.name}
            maxLength={120}
            note={fmt(t.count, { n: seo.title.length, max: TITLE_MAX })}
            value={seo.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          <Field label={t.seoDescription} note={fmt(t.count, { n: seo.description.length, max: DESCRIPTION_MAX })}>
            {({ id }) => <Textarea id={id} rows={3} maxLength={320} value={seo.description} onChange={(e) => set({ description: e.target.value })} />}
          </Field>
          <TextField
            label={t.slug}
            hint={t.slugHint}
            dir="ltr"
            maxLength={180}
            value={slug}
            onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, ""))}
          />
          <TextField label={t.image} hint={t.imageHint} dir="ltr" type="url" value={seo.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} />
          <label className="flex min-h-11 items-start gap-2 text-sm text-ink">
            <input type="checkbox" className="mt-1" checked={seo.noindex} onChange={(e) => set({ noindex: e.target.checked })} />
            <span>
              <span className="font-medium">{t.noindex}</span>
              <span className="block text-xs text-ink-soft">{t.noindexHint}</span>
            </span>
          </label>
          {error && <Alert variant="danger">{error}</Alert>}
          <SectionSaveBar
            section={t.title}
            dirty={dirty}
            saving={busy}
            error={error}
            onSave={() => form.current?.requestSubmit()}
            onDiscard={() => {
              setSeo(saved);
              setSlug(product.slug);
              setError(null);
            }}
          />
        </form>
      </div>
    </ProductPageCard>
  );
}
