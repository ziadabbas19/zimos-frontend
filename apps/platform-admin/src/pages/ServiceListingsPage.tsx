import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Alert, Button } from "@store-builder/ui";
import {
  SERVICE_CATEGORIES,
  adminServiceListingsCreate,
  adminServiceListingsDelete,
  adminServiceListingsList,
  adminServiceListingsUpdate,
  type ServiceCategory,
  type ServiceListing,
  type ServiceListingPayload,
} from "@store-builder/api-client";
import { PageHeader } from "@/components/PageHeader";
import { DataState, EmptyBlock } from "@/components/DataState";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FilterChips, SelectField, TextAreaField, TextField } from "@/components/forms";
import { StatusBadge } from "@/components/StatusBadge";
import { Toggle } from "@/components/Toggle";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { P } from "@/lib/permissions";
import { useAsync } from "@/lib/useAsync";
import { getErrorMessage } from "@/lib/errors";
import { apiClient } from "@/lib/apiClient";
import { formatMinorMoney, toMajorAmount, toMinorAmount } from "@/lib/format";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { getActiveLocale } from "@/i18n/activeLocale";

const STRINGS = {
  en: {
    pageManagement: "Page management",
    landing: "Landing pages",
    ugc: "UGC content",
    video: "Video",
    marketing: "Marketing",
    programming: "Programming",
    consulting: "Consulting",
    storeSetup: "Store setup",
    design: "Design",
    accounting: "Accounting",
    all: "All",
    title: "Service listings",
    description:
      "The providers directory merchants see under Services. Payment between a merchant and a provider happens outside Zimos.",
    newListing: "New listing",
    empty: "No service listings yet.",
    emptyCategory: "No listings in this category.",
    shown: "Shown",
    hidden: "Hidden",
    positionN: "Position {n}",
    editNamed: "Edit {name}",
    deleteNamed: "Delete {name}",
    onRequest: "Price on request",
    whatsappNumber: "WhatsApp +{n}",
    saved: "Listing saved.",
    deleteTitle: "Delete “{name}”?",
    deleteHelp: "Merchants stop seeing it immediately.",
    delete: "Delete",
    deleted: "Listing deleted.",
    needContact: "Add a WhatsApp number, a link or an email so merchants can reach the provider.",
    badPrice: "The price is not a valid amount.",
    editTitle: "Edit listing",
    cancel: "Cancel",
    saving: "Saving…",
    save: "Save",
    category: "Category",
    provider: "Provider",
    titleEn: "Title (English)",
    titleArabic: "Title (Arabic)",
    descEn: "Description (English)",
    descAr: "Description (Arabic)",
    price: "Price",
    priceHint: "Empty = price on request",
    currency: "Currency",
    unit: "Unit",
    unitHint: "e.g. per month",
    whatsapp: "WhatsApp",
    link: "Link",
    email: "Email",
    logo: "Logo URL",
    position: "Position",
    positionHint: "Lower shows first",
    toMerchants: "Shown to merchants",
  },
  ar: {
    pageManagement: "إدارة الصفحات",
    landing: "صفحات الهبوط",
    ugc: "محتوى المستخدمين UGC",
    video: "فيديو",
    marketing: "تسويق",
    programming: "برمجة",
    consulting: "استشارات",
    storeSetup: "تجهيز المتاجر",
    design: "تصميم",
    accounting: "محاسبة",
    all: "الكل",
    title: "قائمة الخدمات",
    description: "دليل مقدمي الخدمات الذي يراه التجار في صفحة الخدمات. الدفع بين التاجر ومقدم الخدمة يتم خارج زيموس.",
    newListing: "خدمة جديدة",
    empty: "لا توجد خدمات بعد.",
    emptyCategory: "لا توجد خدمات في هذه الفئة.",
    shown: "ظاهرة",
    hidden: "مخفية",
    positionN: "الترتيب {n}",
    editNamed: "تعديل {name}",
    deleteNamed: "حذف {name}",
    onRequest: "السعر عند الطلب",
    whatsappNumber: "واتساب ‎+{n}",
    saved: "تم حفظ الخدمة.",
    deleteTitle: "حذف \"{name}\"؟",
    deleteHelp: "يتوقف ظهورها للتجار فورًا.",
    delete: "حذف",
    deleted: "تم حذف الخدمة.",
    needContact: "أضف رقم واتساب أو رابطًا أو بريدًا ليتمكن التجار من الوصول إلى مقدم الخدمة.",
    badPrice: "السعر ليس مبلغًا صالحًا.",
    editTitle: "تعديل الخدمة",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    save: "حفظ",
    category: "الفئة",
    provider: "مقدم الخدمة",
    titleEn: "العنوان (بالإنجليزية)",
    titleArabic: "العنوان (بالعربية)",
    descEn: "الوصف (بالإنجليزية)",
    descAr: "الوصف (بالعربية)",
    price: "السعر",
    priceHint: "فارغ = السعر عند الطلب",
    currency: "العملة",
    unit: "الوحدة",
    unitHint: "مثل: شهريًا",
    whatsapp: "واتساب",
    link: "الرابط",
    email: "البريد الإلكتروني",
    logo: "رابط الشعار",
    position: "الترتيب",
    positionHint: "الأقل يظهر أولًا",
    toMerchants: "ظاهرة للتجار",
  },
} satisfies Messages;

function categoryLabels(): Record<ServiceCategory, string> {
  const tx = STRINGS[getActiveLocale()];
  return {
    page_management: tx.pageManagement,
    landing_pages: tx.landing,
    ugc: tx.ugc,
    video: tx.video,
    marketing: tx.marketing,
    programming: tx.programming,
    consulting: tx.consulting,
    store_setup: tx.storeSetup,
    design: tx.design,
    accounting: tx.accounting,
  };
}

interface ListingForm {
  id?: string;
  category: ServiceCategory;
  title: string;
  titleAr: string;
  description: string;
  descriptionAr: string;
  providerName: string;
  providerLogoUrl: string;
  price: string;
  priceCurrency: string;
  priceUnit: string;
  contactWhatsapp: string;
  contactUrl: string;
  contactEmail: string;
  isActive: boolean;
  position: string;
}

function toForm(l?: ServiceListing): ListingForm {
  return {
    id: l?.id,
    category: l?.category ?? "marketing",
    title: l?.title ?? "",
    titleAr: l?.titleAr ?? "",
    description: l?.description ?? "",
    descriptionAr: l?.descriptionAr ?? "",
    providerName: l?.providerName ?? "",
    providerLogoUrl: l?.providerLogoUrl ?? "",
    price: l && l.priceAmount !== null ? String(toMajorAmount(Number(l.priceAmount), l.priceCurrency ?? "EGP")) : "",
    priceCurrency: l?.priceCurrency ?? "EGP",
    priceUnit: l?.priceUnit ?? "",
    contactWhatsapp: l?.contactWhatsapp ? `+${l.contactWhatsapp}` : "",
    contactUrl: l?.contactUrl ?? "",
    contactEmail: l?.contactEmail ?? "",
    isActive: l?.isActive ?? true,
    position: String(l?.position ?? 0),
  };
}

/** Services marketplace (SPEC §20.5): the providers directory merchants see under "Services". */
export function ServiceListingsPage() {
  const tx = useT(STRINGS);
  const toast = useToast();
  const { can } = useAuth();
  const canManage = can(P.SERVICE_LISTINGS_MANAGE);
  const { data, loading, error, refresh, setData } = useAsync(() => adminServiceListingsList(apiClient), []);
  const [filter, setFilter] = useState<"all" | ServiceCategory>("all");
  const [editing, setEditing] = useState<ListingForm | null>(null);
  const [deleting, setDeleting] = useState<ServiceListing | null>(null);

  const listings = data ?? [];
  const shown = filter === "all" ? listings : listings.filter((l) => l.category === filter);
  const options = [
    { value: "all" as const, label: tx.all, count: listings.length },
    ...SERVICE_CATEGORIES.filter((key) => listings.some((l) => l.category === key)).map((key) => ({
      value: key,
      label: categoryLabels()[key],
      count: listings.filter((l) => l.category === key).length,
    })),
  ];

  return (
    <div>
      <PageHeader
        title={tx.title}
        description={tx.description}
        actions={
          canManage && (
            <Button onClick={() => setEditing(toForm())} disabled={!data}>
              <Plus /> {tx.newListing}
            </Button>
          )
        }
      />
      <DataState loading={loading} error={error} onRetry={() => void refresh()}>
        <FilterChips options={options} value={filter} onChange={setFilter} className="mb-4" />
        {shown.length === 0 ? (
          <EmptyBlock message={listings.length === 0 ? tx.empty : tx.emptyCategory} />
        ) : (
          <ul className="space-y-3">
            {shown.map((l) => (
              <li key={l.id} className="rounded-[var(--radius-card)] bg-paper-raised shadow-[var(--shadow-card)] ring-1 ring-line p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={l.isActive ? "success" : "neutral"}>{l.isActive ? tx.shown : tx.hidden}</StatusBadge>
                  <StatusBadge tone="info">{categoryLabels()[l.category]}</StatusBadge>
                  <span className="text-xs text-ink-soft">{fmt(tx.positionN, { n: l.position })}</span>
                  {canManage && (
                    <div className="ms-auto flex gap-1">
                      <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.editNamed, { name: l.title })} onClick={() => setEditing(toForm(l))}>
                        <Pencil />
                      </Button>
                      <Button size="icon-sm" variant="ghost" aria-label={fmt(tx.deleteNamed, { name: l.title })} onClick={() => setDeleting(l)}>
                        <Trash2 className="text-danger" />
                      </Button>
                    </div>
                  )}
                </div>
                <p className="mt-2 font-semibold text-ink">{l.title}</p>
                <p className="text-sm text-ink-soft">
                  {l.providerName} ·{" "}
                  {l.priceAmount !== null && l.priceCurrency
                    ? `${formatMinorMoney(Number(l.priceAmount), l.priceCurrency)}${l.priceUnit ? ` · ${l.priceUnit}` : ""}`
                    : tx.onRequest}
                </p>
                <p className="mt-1 line-clamp-2 text-sm text-ink-soft">{l.description}</p>
                <p className="mt-1 text-xs text-ink-soft">
                  {[l.contactWhatsapp && fmt(tx.whatsappNumber, { n: l.contactWhatsapp }), l.contactUrl, l.contactEmail].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        )}
      </DataState>

      {editing && (
        <ListingEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            setData((prev) => {
              const list = prev ?? [];
              return list.some((x) => x.id === saved.id) ? list.map((x) => (x.id === saved.id ? saved : x)) : [saved, ...list];
            });
            toast.success(tx.saved);
            setEditing(null);
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={fmt(tx.deleteTitle, { name: deleting?.title ?? "" })}
        description={tx.deleteHelp}
        confirmLabel={tx.delete}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await adminServiceListingsDelete(apiClient, deleting.id);
          setData((prev) => (prev ?? []).filter((x) => x.id !== deleting.id));
          toast.success(tx.deleted);
          setDeleting(null);
        }}
      />
    </div>
  );
}

function ListingEditor({ initial, onClose, onSaved }: { initial: ListingForm; onClose: () => void; onSaved: (listing: ServiceListing) => void }) {
  const tx = useT(STRINGS);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof ListingForm>(k: K, v: ListingForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.contactWhatsapp.trim() && !form.contactUrl.trim() && !form.contactEmail.trim()) {
      setError(tx.needContact);
      return;
    }
    const price = form.price.trim() === "" ? null : Number(form.price);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      setError(tx.badPrice);
      return;
    }
    setBusy(true);
    setError(null);
    const currency = form.priceCurrency.trim().toUpperCase() || "EGP";
    const payload: ServiceListingPayload = {
      category: form.category,
      title: form.title.trim(),
      titleAr: form.titleAr.trim() || null,
      description: form.description.trim(),
      descriptionAr: form.descriptionAr.trim() || null,
      providerName: form.providerName.trim(),
      providerLogoUrl: form.providerLogoUrl.trim() || null,
      priceAmount: price === null ? null : toMinorAmount(price, currency),
      priceCurrency: price === null ? null : currency,
      priceUnit: form.priceUnit.trim() || null,
      contactWhatsapp: form.contactWhatsapp.trim() || null,
      contactUrl: form.contactUrl.trim() || null,
      contactEmail: form.contactEmail.trim() || null,
      isActive: form.isActive,
      position: Math.max(0, Math.floor(Number(form.position)) || 0),
    };
    try {
      onSaved(form.id ? await adminServiceListingsUpdate(apiClient, form.id, payload) : await adminServiceListingsCreate(apiClient, payload));
    } catch (err) {
      setError(getErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !busy && onClose()}
      title={form.id ? tx.editTitle : tx.newListing}
      className="max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {tx.cancel}
          </Button>
          <Button type="submit" form="service-listing-form" disabled={busy}>
            {busy ? tx.saving : tx.save}
          </Button>
        </>
      }
    >
      <form id="service-listing-form" onSubmit={submit} className="space-y-4">
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SelectField label={tx.category} value={form.category} onChange={(e) => set("category", e.target.value as ServiceCategory)}>
            {SERVICE_CATEGORIES.map((key) => (
              <option key={key} value={key}>
                {categoryLabels()[key]}
              </option>
            ))}
          </SelectField>
          <TextField label={tx.provider} required maxLength={200} value={form.providerName} onChange={(e) => set("providerName", e.target.value)} />
          <TextField label={tx.titleEn} required maxLength={200} value={form.title} onChange={(e) => set("title", e.target.value)} />
          <TextField label={tx.titleArabic} dir="rtl" maxLength={200} value={form.titleAr} onChange={(e) => set("titleAr", e.target.value)} />
        </div>
        <TextAreaField label={tx.descEn} required maxLength={2000} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
        <TextAreaField label={tx.descAr} dir="rtl" maxLength={2000} rows={3} value={form.descriptionAr} onChange={(e) => set("descriptionAr", e.target.value)} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextField label={tx.price} hint={tx.priceHint} inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} />
          <TextField label={tx.currency} maxLength={3} value={form.priceCurrency} onChange={(e) => set("priceCurrency", e.target.value)} />
          <TextField label={tx.unit} hint={tx.unitHint} maxLength={60} value={form.priceUnit} onChange={(e) => set("priceUnit", e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <TextField label={tx.whatsapp} type="tel" maxLength={32} value={form.contactWhatsapp} onChange={(e) => set("contactWhatsapp", e.target.value)} />
          <TextField label={tx.link} type="url" maxLength={1000} value={form.contactUrl} onChange={(e) => set("contactUrl", e.target.value)} />
          <TextField label={tx.email} type="email" maxLength={255} value={form.contactEmail} onChange={(e) => set("contactEmail", e.target.value)} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField label={tx.logo} type="url" maxLength={1000} value={form.providerLogoUrl} onChange={(e) => set("providerLogoUrl", e.target.value)} />
          <TextField label={tx.position} hint={tx.positionHint} type="number" min={0} value={form.position} onChange={(e) => set("position", e.target.value)} />
        </div>
        <Toggle checked={form.isActive} onChange={(next) => set("isActive", next)} label={tx.toMerchants} />
      </form>
    </Modal>
  );
}
