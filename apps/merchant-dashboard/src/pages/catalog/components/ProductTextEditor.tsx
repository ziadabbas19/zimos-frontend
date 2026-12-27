import { useState } from "react";
import { Alert, Button, Input } from "@store-builder/ui";
import type { Product } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { Modal } from "@/components/Modal";
import { ProductImage } from "@/components/ProductImage";
import { Textarea } from "@/components/Textarea";
import { useToast } from "@/components/Toast";

/**
 * The names and descriptions of the ticked products, side by side: a store
 * that came in with codes for names ("NR-1042") is written up from one
 * screen instead of one product page after another. Only the products that
 * changed are saved, one at a time; one that is refused stays in the list
 * with its reason, and the rest are saved.
 */

const STRINGS = {
  en: {
    title: "Names and descriptions",
    description: "Edit the ticked products together. Shoppers see the new words after you save.",
    name: "Name of {product}",
    text: "Description of {product}",
    namePlaceholder: "Name",
    textPlaceholder: "Description",
    needName: "A product needs a name.",
    cancel: "Cancel",
    save: "Save",
    saveCount: "Save ({n})",
    saving: "Saving {done} of {n}…",
    saved: "Names and descriptions saved.",
    failed: "Not saved: {n}. The reason is under each one.",
  },
  ar: {
    title: "الأسماء والأوصاف",
    description: "عدّل المنتجات المحددة معًا. يرى العملاء الكلام الجديد بعد الحفظ.",
    name: "اسم {product}",
    text: "وصف {product}",
    namePlaceholder: "الاسم",
    textPlaceholder: "الوصف",
    needName: "المنتج يحتاج إلى اسم.",
    cancel: "إلغاء",
    save: "حفظ",
    saveCount: "حفظ ({n})",
    saving: "جارٍ الحفظ {done} من {n}…",
    saved: "تم حفظ الأسماء والأوصاف.",
    failed: "لم يُحفظ: {n}. السبب مكتوب تحت كل منتج.",
  },
} satisfies Messages;

interface Words {
  name: string;
  description: string;
}

const wordsOf = (product: Product): Words => ({ name: product.name, description: product.description ?? "" });

export function ProductTextEditor({ products, onClose, onDone }: { products: Product[]; onClose: () => void; onDone: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  // What each was when the table opened, moved on as each is saved.
  const [saved, setSaved] = useState<Record<string, Words>>(() => Object.fromEntries(products.map((p) => [p.id, wordsOf(p)])));
  const [draft, setDraft] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<number | null>(null);
  const busy = done !== null;

  const changed = products.filter((p) => draft[p.id].name.trim() !== saved[p.id].name || draft[p.id].description.trim() !== saved[p.id].description.trim());
  const someSaved = products.some((p) => saved[p.id].name !== p.name || saved[p.id].description !== (p.description ?? ""));
  const set = (id: string, patch: Partial<Words>) => setDraft((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));
  const close = () => (someSaved ? onDone() : onClose());

  async function save() {
    const failed: Record<string, string> = {};
    setErrors({});
    setDone(0);
    for (const [at, product] of changed.entries()) {
      setDone(at + 1);
      const words = { name: draft[product.id].name.trim(), description: draft[product.id].description.trim() };
      if (!words.name) {
        failed[product.id] = t.needName;
        continue;
      }
      try {
        await apiClient.updateProduct(workspaceId, product.id, words);
        setSaved((prev) => ({ ...prev, [product.id]: words }));
      } catch (err) {
        failed[product.id] = errorMessage(err);
      }
    }
    setDone(null);
    setErrors(failed);
    if (Object.keys(failed).length > 0) return;
    toast.success(t.saved);
    onDone();
  }

  return (
    <Modal
      open
      onClose={busy ? () => {} : close}
      title={t.title}
      description={t.description}
      className="max-w-5xl"
      footer={
        <>
          <Button type="button" variant="outline" className="min-h-11" disabled={busy} onClick={close}>
            {t.cancel}
          </Button>
          <Button type="button" className="min-h-11" disabled={busy || changed.length === 0} onClick={() => void save()}>
            {busy ? fmt(t.saving, { done: done ?? 0, n: changed.length }) : changed.length === 0 ? t.save : fmt(t.saveCount, { n: changed.length })}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        {Object.keys(errors).length > 0 && <Alert variant="danger">{fmt(t.failed, { n: Object.keys(errors).length })}</Alert>}
        <ul className="space-y-3">
          {products.map((product) => (
            <li key={product.id} className="flex items-start gap-3 rounded-[0.5rem] border border-line p-3">
              <ProductImage media={product.media?.[0]} alt="" className="size-14 shrink-0 rounded-[0.5rem]" size={56} />
              <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
                <Input
                  dir="auto"
                  maxLength={300}
                  disabled={busy}
                  aria-label={fmt(t.name, { product: product.name })}
                  placeholder={t.namePlaceholder}
                  value={draft[product.id].name}
                  onChange={(e) => set(product.id, { name: e.target.value })}
                  className="h-11"
                />
                <Textarea
                  dir="auto"
                  rows={2}
                  disabled={busy}
                  aria-label={fmt(t.text, { product: product.name })}
                  placeholder={t.textPlaceholder}
                  value={draft[product.id].description}
                  onChange={(e) => set(product.id, { description: e.target.value })}
                />
                {errors[product.id] && <p className="text-sm text-danger sm:col-span-2">{errors[product.id]}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}
