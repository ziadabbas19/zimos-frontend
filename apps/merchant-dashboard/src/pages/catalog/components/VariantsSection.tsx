import { useState } from "react";
import { IconButton } from "@/components/IconButton";
import { IconDelete, IconEdit, IconLayers } from "@/components/icons";
import { Button, Card, CardContent } from "@store-builder/ui";
import type { Variant } from "@store-builder/api-client";
import { HelpMark } from "@/components/HelpMark";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { formatMoney, formatOptions } from "@/lib/format";
import { useToast } from "@/components/Toast";
import { Modal } from "@/components/Modal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ToneIcon } from "@/components/IconTile";
import { StatusBadge } from "@/components/StatusBadge";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { useErrorMessage } from "@/lib/errorMessages";
import { useCatalogLabels } from "../catalogLabels";
import { VariantForm } from "./VariantForm";
import { TABLE_HEAD } from "@/components/tableHead";

const STRINGS = {
  en: {
    title: "Variants",
    description: "Each buyable row: size / colour, its price and stock.",
    add: "Add variant",
    empty: "No variants yet. Add at least one so the product can be sold.",
    colVariant: "Variant",
    colSku: "SKU",
    colPrice: "Price",
    colStock: "Stock",
    colStatus: "Status",
    colActions: "Actions",
    archivedWithProduct: "Archived with product",
    archivedWithProductHint: "Comes back when the product is restored.",
    edit: "Edit",
    delete: "Archive",
    addTitle: "Add variant",
    editTitle: "Edit variant",
    deleteTitle: "Archive this variant?",
    deleteDescription:
      "It stops being sold, and nothing is removed: order lines and inventory history that reference it stay intact.",
    deleteConfirm: "Archive variant",
    working: "Archiving…",
    cancel: "Cancel",
    archivedToast: "Variant archived.",
    addedToast: "Variant added.",
    savedToast: "Variant saved.",
  },
  ar: {
    title: "المتغيرات",
    description: "كل صف قابل للشراء: المقاس / اللون وسعره ومخزونه.",
    add: "إضافة متغير",
    empty: "لا توجد متغيرات بعد. أضف متغيرًا واحدًا على الأقل حتى يمكن بيع المنتج.",
    colVariant: "المتغير",
    colSku: "SKU",
    colPrice: "السعر",
    colStock: "المخزون",
    colStatus: "الحالة",
    colActions: "إجراءات",
    archivedWithProduct: "مؤرشف مع المنتج",
    archivedWithProductHint: "يعود عند استعادة المنتج.",
    edit: "تعديل",
    delete: "أرشفة",
    addTitle: "إضافة متغير",
    editTitle: "تعديل المتغير",
    deleteTitle: "أرشفة هذا المتغير؟",
    deleteDescription:
      "يتوقف بيعه ولا يُحذف شيء: تبقى بنود الطلبات وسجل المخزون المرتبطة به كما هي.",
    deleteConfirm: "أرشفة المتغير",
    working: "جارٍ الأرشفة…",
    cancel: "إلغاء",
    archivedToast: "تمت أرشفة المتغير.",
    addedToast: "تمت إضافة المتغير.",
    savedToast: "تم حفظ المتغير.",
  },
} satisfies Messages;

interface Props {
  productId: string;
  variants: Variant[];
  onChanged: () => void;
}

export function VariantsSection({ productId, variants, onChanged }: Props) {
  const t = useT(STRINGS);
  const labels = useCatalogLabels();
  const errorMessage = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Variant | null>(null);
  const [deleting, setDeleting] = useState<Variant | null>(null);

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await apiClient.deleteVariant(workspaceId, deleting.id);
    } catch (err) {
      throw new Error(errorMessage(err));
    }
    toast.success(t.archivedToast);
    setDeleting(null);
    onChanged();
  }

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                <ToneIcon icon={IconLayers} tone="orange" />
                {t.title}
              </h2>
              <HelpMark>{t.description}</HelpMark>
            </div>
          </div>
          <Button size="sm" onClick={() => setAdding(true)}>
            {t.add}
          </Button>
        </div>

        {variants.length === 0 ? (
          <p className="rounded-[0.5rem] border border-dashed border-line px-4 py-6 text-center text-sm text-ink-soft">
            {t.empty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table data-phone="cards" className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className={TABLE_HEAD}>
                  <th className="py-2 pe-3 text-start font-medium">{t.colVariant}</th>
                  <th className="py-2 pe-3 text-start font-medium">{t.colSku}</th>
                  <th className="py-2 pe-3 text-start font-medium">{t.colPrice}</th>
                  <th className="py-2 pe-3 text-start font-medium">{t.colStock}</th>
                  <th className="py-2 pe-3 text-start font-medium">{t.colStatus}</th>
                  <th className="py-2 font-medium">
                    <span className="sr-only">{t.colActions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {variants.map((v) => (
                  <tr key={v.id} className="border-b border-line last:border-0">
                    <td className="py-2 pe-3 text-ink">
                      {formatOptions(v.optionValues) || <span className="text-ink-soft">—</span>}
                    </td>
                    <td data-label={t.colSku} className="py-2 pe-3 text-ink-soft">{v.sku || "—"}</td>
                    <td data-label={t.colPrice} className="py-2 pe-3 text-ink-soft">{formatMoney(v.priceAmount, v.currency)}</td>
                    <td data-label={t.colStock} className="py-2 pe-3 text-ink-soft">
                      {v.stockOnHand}
                      {v.reservedStock ? ` (−${v.reservedStock})` : ""}
                    </td>
                    <td data-label={t.colStatus} className="py-2 pe-3">
                      <StatusBadge
                        value={v.status}
                        text={v.archivedWithProduct ? t.archivedWithProduct : labels.status(v.status)}
                      />
                      {v.archivedWithProduct && (
                        <span className="sr-only"> {t.archivedWithProductHint}</span>
                      )}
                    </td>
                    <td className="py-2 text-end whitespace-nowrap">
                      <IconButton icon={IconEdit} label={t.edit} onClick={() => setEditing(v)} />
                      <IconButton icon={IconDelete} label={t.delete} className="hover:bg-danger-soft hover:text-danger" onClick={() => setDeleting(v)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>

      <Modal open={adding} onClose={() => setAdding(false)} title={t.addTitle}>
        <VariantForm
          productId={productId}
          like={variants[variants.length - 1]}
          onAdded={onChanged}
          onCancel={() => setAdding(false)}
          onDone={() => {
            setAdding(false);
            toast.success(t.addedToast);
            onChanged();
          }}
        />
      </Modal>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={t.editTitle}>
        {editing && (
          <VariantForm
            productId={productId}
            variant={editing}
            onCancel={() => setEditing(null)}
            onDone={() => {
              setEditing(null);
              toast.success(t.savedToast);
              onChanged();
            }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={t.deleteTitle}
        description={t.deleteDescription}
        confirmLabel={t.deleteConfirm}
        busyLabel={t.working}
        cancelLabel={t.cancel}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={confirmDelete}
      />
    </Card>
  );
}
