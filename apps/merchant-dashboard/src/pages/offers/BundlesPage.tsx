import { useState } from "react";
import { IconDelete, IconEdit, IconLayers, IconPlus, IconPower, IconProducts } from "@/components/icons";
import { Button } from "@store-builder/ui";
import {
  bundlesDelete,
  bundlesGet,
  bundlesList,
  bundlesSetProducts,
  bundlesUpdate,
  type BundleDto,
  type BundleTierDto,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { useCachedAsync } from "@/lib/useCachedAsync";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatMoney } from "@/lib/format";
import { pluralOf } from "@/lib/plural";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { EmptyState } from "@/components/EmptyState";
import { Modal } from "@/components/Modal";
import { ProductChecklist } from "@/components/ProductChecklist";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import type { ContextMenuItem } from "@/components/ContextMenu";
import { useToast } from "@/components/Toast";
import { BundleEditorDialog } from "./BundleEditorDialog";
import { OfferNumbers, useOfferStats } from "./OfferNumbers";
import { FormProblem, OfferList, OfferListState, OfferPage, OfferRow, SheetActions, TOUCH_BUTTON } from "./OfferKit";

/**
 * Quantity bundles: the list of the store's bundles — each with
 * its ladder in one line, the products that use it, its numbers and its state
 * switch. A row opens the bundle's sheet; «…» holds its products and delete.
 */

const STRINGS = {
  en: {
    title: "Bundles",
    description: "Buy more, pay less per piece. Build one and use it on any number of products.",
    newBundle: "New bundle",
    listLabel: "Your bundles",
    emptyTitle: "No bundles yet",
    emptyDescription: "For example, 5% off two pieces and 10% off three.",
    onProducts_one: "On {n} product",
    onProducts_other: "On {n} products",
    noProducts: "Not on any product yet",
    edit: "Edit",
    chooseProducts: "Choose its products",
    turnOn: "Turn on",
    turnOff: "Turn off",
    delete: "Delete",
    deleteTitle: "Delete “{name}”?",
    deleteHint: "Its products go back to their normal price. Orders already placed keep theirs.",
    deleted: "“{name}” was deleted.",
    pauseTitle: "Turn off “{name}”?",
    pauseHint_one: "{n} product goes back to its normal price for every shopper, until you turn it on again.",
    pauseHint_other: "{n} products go back to their normal price for every shopper, until you turn it on again.",
    turnedOn: "“{name}” is on.",
    turnedOff: "“{name}” is off.",
    pieces_one: "{n} piece",
    pieces_other: "{n} pieces",
    tier_percentage: "{q}: {v}% off",
    tier_fixed_price: "{q} for {v}",
    tier_fixed_amount_off: "{q}: {v} off",
    tier_buy_x_get_y: "{q}: {v} free",
    tier_none: "{q}",
    tierJoin: " · ",
    withFreeShipping: "{tier} + free shipping",
    productsTitle: "Products of “{name}”",
    productsDescription: "A product has one bundle. Ticking a product here takes it off any other bundle.",
    productsSaved: "Products saved.",
  },
  ar: {
    title: "الباقات",
    description: "اشترِ أكثر وادفع أقل للقطعة. أنشئ باقة واستخدمها على أي عدد من المنتجات.",
    newBundle: "باقة جديدة",
    listLabel: "باقاتك",
    emptyTitle: "لا توجد باقات بعد",
    emptyDescription: "مثلًا: خصم 5% على قطعتين و10% على ثلاث.",
    onProducts_one: "على منتج واحد",
    onProducts_two: "على منتجين",
    onProducts_few: "على {n} منتجات",
    onProducts_many: "على {n} منتجًا",
    onProducts_other: "على {n} منتج",
    noProducts: "غير مستخدمة على أي منتج بعد",
    edit: "تعديل",
    chooseProducts: "اختيار منتجاتها",
    turnOn: "تفعيل",
    turnOff: "إيقاف",
    delete: "حذف",
    deleteTitle: "حذف «{name}»؟",
    deleteHint: "ستعود منتجاتها إلى سعرها العادي. الطلبات التي تمت بها تبقى كما هي.",
    deleted: "تم حذف «{name}».",
    pauseTitle: "إيقاف «{name}»؟",
    pauseHint_one: "سيعود منتج واحد إلى سعره العادي لكل العملاء، إلى أن تفعّلها من جديد.",
    pauseHint_two: "سيعود منتجان إلى سعرهما العادي لكل العملاء، إلى أن تفعّلها من جديد.",
    pauseHint_few: "ستعود {n} منتجات إلى سعرها العادي لكل العملاء، إلى أن تفعّلها من جديد.",
    pauseHint_many: "سيعود {n} منتجًا إلى سعره العادي لكل العملاء، إلى أن تفعّلها من جديد.",
    pauseHint_other: "سيعود {n} منتج إلى سعره العادي لكل العملاء، إلى أن تفعّلها من جديد.",
    turnedOn: "تم تفعيل «{name}».",
    turnedOff: "تم إيقاف «{name}».",
    pieces_one: "قطعة واحدة",
    pieces_two: "قطعتان",
    pieces_few: "{n} قطع",
    pieces_many: "{n} قطعة",
    pieces_other: "{n} قطعة",
    tier_percentage: "{q}: خصم {v}%",
    tier_fixed_price: "{q} بسعر {v}",
    tier_fixed_amount_off: "{q}: خصم {v}",
    tier_buy_x_get_y: "{q}: {v} مجانًا",
    tier_none: "{q}",
    tierJoin: " · ",
    withFreeShipping: "{tier} + شحن مجاني",
    productsTitle: "منتجات «{name}»",
    productsDescription: "للمنتج باقة واحدة. تحديد منتج هنا ينقله من أي باقة أخرى.",
    productsSaved: "تم حفظ المنتجات.",
  },
} satisfies Messages;

type Strings = (typeof STRINGS)["en"];

function tierText(tier: BundleTierDto, t: Strings): string {
  const q = pluralOf(t, "pieces", tier.quantity);
  const base = !tier.discountValue
    ? fmt(t.tier_none, { q })
    : fmt(t[`tier_${tier.discountType}`], {
        q,
        v:
          tier.discountType === "percentage"
            ? tier.discountValue / 100
            : tier.discountType === "buy_x_get_y"
              ? tier.discountValue
              : formatMoney(tier.discountValue),
      });
  return tier.freeShipping ? fmt(t.withFreeShipping, { tier: base }) : base;
}

export function BundlesPage() {
  // Each offer's views, acceptances and added revenue.
  const stats = useOfferStats();
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  // Shown at once from the session's copy on the way back from the hub, and read again behind it.
  const list = useCachedAsync(`offer-bundles:${workspaceId}`, () => bundlesList(apiClient, workspaceId), [workspaceId]);
  const [editing, setEditing] = useState<BundleDto | "new" | null>(null);
  const [assigning, setAssigning] = useState<BundleDto | null>(null);
  const [deleting, setDeleting] = useState<BundleDto | null>(null);
  const [pausing, setPausing] = useState<BundleDto | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const bundles = list.data ?? [];
  const reload = () => list.refresh({ silent: true });

  /** The switch moves at once; a refusal puts it back and says why. Undo is the opposite call. */
  async function setActive(bundle: BundleDto, isActive: boolean, undoable = true): Promise<void> {
    setBusyId(bundle.id);
    list.setData((prev) => (prev ?? []).map((b) => (b.id === bundle.id ? { ...b, isActive } : b)));
    try {
      await bundlesUpdate(apiClient, workspaceId, bundle.id, { isActive });
      const said = fmt(isActive ? t.turnedOn : t.turnedOff, { name: bundle.name });
      if (undoable) toast.undo(said, () => setActive(bundle, !isActive, false));
      else toast.success(said);
      void reload();
    } catch (err) {
      list.setData((prev) => (prev ?? []).map((b) => (b.id === bundle.id ? { ...b, isActive: !isActive } : b)));
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  /** Turning off a bundle that products use changes their prices in the store at once: asked first. */
  function toggle(bundle: BundleDto, next: boolean) {
    if (!next && bundle.productCount > 0) setPausing(bundle);
    else void setActive(bundle, next);
  }

  const newButton = (
    <Button type="button" className={TOUCH_BUTTON} onClick={() => setEditing("new")}>
      <IconPlus className="size-4" aria-hidden />
      {t.newBundle}
    </Button>
  );

  const menuFor = (bundle: BundleDto): ContextMenuItem[] => [
    { id: "edit", label: t.edit, icon: IconEdit, onSelect: () => setEditing(bundle) },
    { id: "products", label: t.chooseProducts, icon: IconProducts, onSelect: () => setAssigning(bundle) },
    { id: "toggle", label: bundle.isActive ? t.turnOff : t.turnOn, icon: IconPower, onSelect: () => toggle(bundle, !bundle.isActive) },
    { id: "delete", label: t.delete, icon: IconDelete, destructive: true, separatorBefore: true, onSelect: () => setDeleting(bundle) },
  ];

  return (
    <OfferPage title={t.title} description={t.description} primaryAction={bundles.length > 0 ? newButton : undefined}>
      <OfferListState loading={list.loading} error={list.error} onRetry={() => void list.refresh()}>
        {bundles.length === 0 ? (
          <EmptyState icon={<IconLayers />} title={t.emptyTitle} description={t.emptyDescription} action={newButton} />
        ) : (
          <OfferList label={t.listLabel}>
            {bundles.map((bundle) => (
              <OfferRow
                key={bundle.id}
                name={bundle.name}
                line={<bdi>{bundle.tiers.map((tier) => tierText(tier, t)).join(t.tierJoin)}</bdi>}
                details={
                  <>
                    <span className="tabular-nums">
                      {bundle.productCount > 0 ? pluralOf(t, "onProducts", bundle.productCount) : t.noProducts}
                    </span>
                    <OfferNumbers stat={stats?.bundles[bundle.id]} />
                  </>
                }
                onOpen={() => setEditing(bundle)}
                toggle={{ checked: bundle.isActive, busy: busyId === bundle.id, onChange: (next) => toggle(bundle, next) }}
                menu={menuFor(bundle)}
              />
            ))}
          </OfferList>
        )}
      </OfferListState>

      {editing && (
        <BundleEditorDialog
          bundle={editing === "new" ? undefined : editing}
          onProducts={
            editing === "new"
              ? undefined
              : (bundle) => {
                  setAssigning(bundle);
                  setEditing(null);
                  void reload();
                }
          }
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            const wasNew = editing === "new";
            setEditing(null);
            void reload();
            // A new bundle does nothing until it is on a product: go there next.
            if (wasNew) setAssigning(saved);
          }}
        />
      )}
      {assigning && (
        <BundleProductsDialog
          bundle={assigning}
          onClose={() => setAssigning(null)}
          onSaved={() => {
            setAssigning(null);
            void reload();
          }}
        />
      )}
      <ConfirmDialog
        open={pausing !== null}
        title={fmt(t.pauseTitle, { name: pausing?.name ?? "" })}
        description={pluralOf(t, "pauseHint", pausing?.productCount ?? 0)}
        confirmLabel={t.turnOff}
        onCancel={() => setPausing(null)}
        onConfirm={() => {
          if (pausing) void setActive(pausing, false);
          setPausing(null);
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={fmt(t.deleteTitle, { name: deleting?.name ?? "" })}
        description={t.deleteHint}
        confirmLabel={t.delete}
        destructive
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await bundlesDelete(apiClient, workspaceId, deleting.id);
          toast.success(fmt(t.deleted, { name: deleting.name }));
          setDeleting(null);
          void reload();
        }}
      />
    </OfferPage>
  );
}

function BundleProductsDialog({ bundle, onClose, onSaved }: { bundle: BundleDto; onClose: () => void; onSaved: () => void }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const own = useAsync(async () => {
    const full = await bundlesGet(apiClient, workspaceId, bundle.id);
    setSelected(new Set((full.products ?? []).map((p) => p.id)));
  }, [workspaceId, bundle.id]);

  async function save() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      await bundlesSetProducts(apiClient, workspaceId, bundle.id, [...selected]);
      toast.success(t.productsSaved);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={busy ? () => {} : onClose}
      title={fmt(t.productsTitle, { name: bundle.name })}
      description={t.productsDescription}
      footer={<SheetActions busy={busy} disabled={!selected} onCancel={onClose} onSave={() => void save()} />}
    >
      <div className="space-y-3">
        <ProductChecklist selected={selected} onChange={setSelected} disabled={busy} />
        <FormProblem>{error ?? (own.error ? errorMessage(own.error) : null)}</FormProblem>
      </div>
    </Modal>
  );
}
