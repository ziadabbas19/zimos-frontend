import { useState, type FormEvent } from "react";
import { Alert, Button } from "@store-builder/ui";
import type { ShippingSettingsResponse } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { useAsync } from "@/lib/useAsync";
import { getFieldErrors } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { APPS_ENABLED } from "@/lib/features";
import { majorToMinor, minorToMajorInput } from "@/lib/format";
import { fmt, useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { DataState } from "@/components/DataState";
import { Field } from "@/components/Field";
import { HelpMark } from "@/components/HelpMark";
import { MoneyInput } from "@/components/MoneyInput";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { useToast } from "@/components/Toast";
import { parseRates } from "./pasteRates";

const STRINGS = {
  en: {
    defaultRate: "Default shipping price",
    defaultRateHint: "Charged for any governorate without its own price. Leave blank to charge nothing.",
    threshold: "Free shipping from",
    thresholdHint: "Orders with a subtotal at or above this amount ship free. Leave blank to turn off.",
    carrier: "Default courier",
    carrierHint: "Preselected when you ship an order. You can pick another one per order; the customer's price never changes.",
    carrierNone: "No preference",
    carrierManual: "Manual (I book the courier myself)",
    carrierNotConnected: "{name} (not connected)",
    governorates: "Price per governorate",
    fillAll: "One price for all",
    fillAllApply: "Fill",
    paste: "Paste a price list",
    pasteLabel: "A line for each governorate: its name, then the price",
    pasteApply: "Read the prices",
    pasteDone: "Prices filled: {n}. Check them, then save.",
    pasteUnread: "Not understood: {lines}",
    governoratesHint: "Leave blank to use the default price. 0 ships there free.",
    tierModeNote:
      "This store prices shipping by weight tier, so the prices per governorate below are not used until you switch back to rate pricing. The default price and free-shipping threshold still apply.",
    invalidAmount: "Enter an amount of 0 or more, or leave it blank.",
    save: "Save shipping prices",
    saving: "Saving…",
    saved: "Shipping prices saved.",
    whichPrice:
      "The first of these that is set is the price: the offer's own shipping price, free shipping when every product ships free, free shipping from an amount, the governorate's price, its zone's rate, then the default price.",
    whichPriceTiers:
      "The first of these that is set is the price: the offer's own shipping price, free shipping when every product ships free, free shipping from an amount, the zone's price for the order's weight, then the default price.",
    productNote: "Individual products can also ship free or add an extra fee. Set it in each product's details.",
    areas: "Where you deliver",
    areasHint:
      "Orders from any other governorate are refused at checkout. Keep the governorate field on in the checkout form.",
    areasOnly: "Only deliver to the governorates I tick",
    areasNone: "Tick at least one governorate, or switch this off.",
    minimumNote: APPS_ENABLED ? "A minimum order amount is set in Discounts → Minimum order." : "A minimum order amount is set in Offers → Order rules.",
    pickup: "Pickup from the store",
    pickupOn: "Let customers pick up their order from the store",
    pickupHint: "The checkout offers pickup with no delivery fee and no address. Mark the order delivered when the customer collects it.",
    pickupAddress: "Store address shown to the customer",
    pickupPhone: "Store phone",
    pickupNote: "Pickup note (for example: ready in 20 minutes)",
  },
  ar: {
    defaultRate: "سعر الشحن الافتراضي",
    defaultRateHint: "يُطبَّق على أي محافظة ليس لها سعر خاص. اتركه فارغًا لعدم احتساب أي مبلغ.",
    threshold: "الشحن مجاني ابتداءً من",
    thresholdHint: "الطلبات التي يبلغ إجماليها المبدئي هذا المبلغ أو أكثر تُشحن مجانًا. اتركه فارغًا لإيقافه.",
    carrier: "شركة الشحن الافتراضية",
    carrierHint: "تُختار تلقائيًا عند شحن الطلب. يمكنك اختيار شركة أخرى لكل طلب، ولا يتغير السعر الذي دفعه العميل.",
    carrierNone: "بدون تفضيل",
    carrierManual: "يدوي (أحجز مع شركة الشحن بنفسي)",
    carrierNotConnected: "{name} (غير متصلة)",
    governorates: "السعر حسب المحافظة",
    fillAll: "سعر واحد للكل",
    fillAllApply: "تعبئة",
    paste: "لصق قائمة أسعار",
    pasteLabel: "سطر لكل محافظة: اسمها ثم السعر",
    pasteApply: "قراءة الأسعار",
    pasteDone: "الأسعار التي تمت تعبئتها: {n}. راجعها ثم احفظ.",
    pasteUnread: "غير مفهوم: {lines}",
    governoratesHint: "اتركه فارغًا لاستخدام السعر الافتراضي. أدخل 0 لشحن مجاني إليها.",
    tierModeNote:
      "يحتسب هذا المتجر الشحن حسب شرائح الوزن، لذلك لا تُستخدم أسعار المحافظات أدناه حتى تعود إلى التسعير بالأسعار. يظل السعر الافتراضي وحد الشحن المجاني مطبقين.",
    invalidAmount: "أدخل مبلغًا يساوي 0 أو أكثر، أو اتركه فارغًا.",
    save: "حفظ أسعار الشحن",
    saving: "جارٍ الحفظ…",
    saved: "تم حفظ أسعار الشحن.",
    whichPrice:
      "يُطبَّق أول سعر محدد بهذا الترتيب: سعر الشحن الخاص بالعرض، ثم الشحن المجاني إذا كان شحن كل المنتجات مجانيًا، ثم الشحن المجاني ابتداءً من مبلغ، ثم سعر المحافظة، ثم سعر منطقتها، ثم السعر الافتراضي.",
    whichPriceTiers:
      "يُطبَّق أول سعر محدد بهذا الترتيب: سعر الشحن الخاص بالعرض، ثم الشحن المجاني إذا كان شحن كل المنتجات مجانيًا، ثم الشحن المجاني ابتداءً من مبلغ، ثم سعر المنطقة حسب وزن الطلب، ثم السعر الافتراضي.",
    productNote: "يمكن أيضًا جعل شحن منتج بعينه مجانيًا أو إضافة رسوم إضافية عليه، من بيانات كل منتج.",
    areas: "مناطق التوصيل",
    areasHint:
      "تُرفض الطلبات من أي محافظة أخرى عند الدفع. أبقِ حقل المحافظة ظاهرًا في نموذج الدفع.",
    areasOnly: "التوصيل إلى المحافظات التي أحددها فقط",
    areasNone: "حدّد محافظة واحدة على الأقل، أو أوقف هذا الخيار.",
    minimumNote: APPS_ENABLED ? "يُضبط الحد الأدنى للطلب من الخصومات ← الحد الأدنى للطلب." : "يُضبط الحد الأدنى للطلب من العروض ← قواعد الطلب.",
    pickup: "الاستلام من المتجر",
    pickupOn: "السماح للعملاء باستلام الطلب من المتجر",
    pickupHint: "تعرض صفحة الدفع خيار الاستلام بدون رسوم توصيل وبدون عنوان. حدِّد الطلب كمُسلَّم عندما يستلمه العميل.",
    pickupAddress: "عنوان المتجر الذي يظهر للعميل",
    pickupPhone: "هاتف المتجر",
    pickupNote: "ملاحظة الاستلام (مثال: جاهز خلال 20 دقيقة)",
  },
} satisfies Messages;

/** "" -> null; a valid amount -> minor units; anything else -> "invalid". */
function parseAmount(input: string): number | null | "invalid" {
  if (input.trim() === "") return null;
  const minor = majorToMinor(input);
  return Number.isFinite(minor) && minor >= 0 ? minor : "invalid";
}

/**
 * The store's shipping prices: a default, a price per governorate, a free-
 * shipping threshold and the default courier. Saved through PATCH
 * /shipping/settings (shipping.manage), audited server-side.
 */
export function ShippingSettingsSection({ currency, onSaved }: { currency: string; onSaved?: () => Promise<void> | void }) {
  const workspaceId = useWorkspaceId();
  const data = useAsync(() => apiClient.getShippingSettings(workspaceId), [workspaceId]);

  return (
    <section className="rounded-[var(--radius-card)] border border-line p-5" data-search-anchor="shipping-prices">
      <DataState loading={data.loading} error={data.error} empty={false} onRetry={() => data.refresh()}>
        {data.data && (
          <SettingsForm
            // Re-seed the form from what the server saved.
            key={JSON.stringify(data.data.settings)}
            initial={data.data}
            currency={currency}
            onSaved={async (settings) => {
              data.setData({ ...data.data!, settings });
              await onSaved?.();
            }}
          />
        )}
      </DataState>
    </section>
  );
}

function SettingsForm({
  initial,
  currency,
  onSaved,
}: {
  initial: ShippingSettingsResponse;
  currency: string;
  onSaved: (settings: ShippingSettingsResponse["settings"]) => Promise<void>;
}) {
  const workspaceId = useWorkspaceId();
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { settings, governorates, carriers } = initial;

  const [defaultRate, setDefaultRate] = useState(minorToMajorInput(settings.defaultRateAmount));
  const [threshold, setThreshold] = useState(minorToMajorInput(settings.freeShippingThresholdAmount));
  const [carrier, setCarrier] = useState(settings.defaultCarrierCode ?? "");
  const [areasOnly, setAreasOnly] = useState((settings.servedGovernorates ?? []).length > 0);
  const [served, setServed] = useState<string[]>(settings.servedGovernorates ?? []);
  const [pickup, setPickup] = useState(settings.storePickup ?? { enabled: false, address: "", phone: "", note: "" });
  const [rates, setRates] = useState<Record<string, string>>(() =>
    Object.fromEntries(governorates.map((g) => [g.code, minorToMajorInput(settings.governorateRates[g.code])]))
  );
  const [fillAll, setFillAll] = useState("");
  // The pasted list while its box is open, and what reading it came to.
  const [pasted, setPasted] = useState<string | null>(null);
  const [pasteResult, setPasteResult] = useState<{ n: number; unread: string[] } | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const form = JSON.stringify([defaultRate, threshold, carrier, areasOnly, served, pickup, rates]);
  const [savedForm, setSavedForm] = useState(form);
  useReportDirty(form !== savedForm);

  function readPasted() {
    const { rates: read, unread } = parseRates(pasted ?? "", governorates);
    setRates((prev) => ({ ...prev, ...read }));
    setPasteResult({ n: Object.keys(read).length, unread });
    if (unread.length === 0) setPasted(null);
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const errs: Record<string, string> = {};
    const defaultAmount = parseAmount(defaultRate);
    const thresholdAmount = parseAmount(threshold);
    if (defaultAmount === "invalid") errs.defaultRateAmount = t.invalidAmount;
    if (thresholdAmount === "invalid") errs.freeShippingThresholdAmount = t.invalidAmount;
    const governorateRates: Record<string, number> = {};
    for (const g of governorates) {
      const amount = parseAmount(rates[g.code] ?? "");
      if (amount === "invalid") errs[`governorateRates.${g.code}`] = t.invalidAmount;
      else if (amount !== null) governorateRates[g.code] = amount;
    }
    if (areasOnly && served.length === 0) errs.servedGovernorates = t.areasNone;
    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSaving(true);
    try {
      const saved = await apiClient.updateShippingSettings(workspaceId, {
        defaultRateAmount: defaultAmount as number | null,
        freeShippingThresholdAmount: thresholdAmount as number | null,
        governorateRates,
        defaultCarrierCode: carrier || null,
        servedGovernorates: areasOnly ? governorates.map((g) => g.code).filter((code) => served.includes(code)) : [],
        storePickup: { ...pickup, address: pickup.address.trim(), phone: pickup.phone.trim(), note: pickup.note.trim() },
      });
      toast.success(t.saved);
      setSavedForm(form);
      await onSaved(saved);
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-5">
      {formError && <Alert variant="danger">{formError}</Alert>}

      <div className="grid gap-4 @md:grid-cols-2 @4xl:grid-cols-3">
        <MoneyInput
          label={t.defaultRate}
          currency={currency}
          value={defaultRate}
          onChange={setDefaultRate}
          error={fieldErrors.defaultRateAmount}
          hint={t.defaultRateHint}
        />
        <MoneyInput
          label={t.threshold}
          currency={currency}
          value={threshold}
          onChange={setThreshold}
          error={fieldErrors.freeShippingThresholdAmount}
          hint={t.thresholdHint}
        />
        <Field label={t.carrier} hint={t.carrierHint} error={fieldErrors.defaultCarrierCode}>
          {({ id, ...aria }) => (
            <Select id={id} {...aria} value={carrier} onChange={(e) => setCarrier(e.target.value)}>
              <option value="">{t.carrierNone}</option>
              <option value="manual">{t.carrierManual}</option>
              {/* Only what can book: a courier that is not connected would be passed over in silence. */}
              {carriers.filter((c) => c.connected || c.code === settings.defaultCarrierCode).map((c) => (
                <option key={c.code} value={c.code}>
                  {c.connected ? c.name : fmt(t.carrierNotConnected, { name: c.name })}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <fieldset className="space-y-3">
        <legend className="flex items-center gap-1.5 text-sm font-medium text-ink">
          {t.governorates}
          <HelpMark>{t.governoratesHint}</HelpMark>
        </legend>
        {settings.pricingMode === "weight_tiers" && <Alert variant="info">{t.tierModeNote}</Alert>}
        {/* 27 boxes by hand is an afternoon: one price for all of them, or the list the merchant already has. */}
        <div className="flex flex-wrap items-end gap-2">
          <MoneyInput label={t.fillAll} currency={currency} value={fillAll} onChange={setFillAll} className="w-40" />
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={parseAmount(fillAll) === null || parseAmount(fillAll) === "invalid"}
            onClick={() => setRates(Object.fromEntries(governorates.map((g) => [g.code, fillAll.trim()])))}
          >
            {t.fillAllApply}
          </Button>
          <Button type="button" variant="outline" className="min-h-11" aria-expanded={pasted !== null} onClick={() => setPasted(pasted === null ? "" : null)}>
            {t.paste}
          </Button>
        </div>
        {pasted !== null && (
          <div className="space-y-2">
            <Field label={t.pasteLabel}>
              {({ id }) => <Textarea id={id} dir="auto" rows={6} value={pasted} onChange={(e) => setPasted(e.target.value)} />}
            </Field>
            <Button type="button" className="min-h-11" disabled={!pasted.trim()} onClick={readPasted}>
              {t.pasteApply}
            </Button>
          </div>
        )}
        {pasteResult && (
          <p role="status" className="text-sm text-ink-soft">
            {fmt(t.pasteDone, { n: pasteResult.n })}
            {pasteResult.unread.length > 0 && <span className="block text-danger">{fmt(t.pasteUnread, { lines: pasteResult.unread.join(" · ") })}</span>}
          </p>
        )}
        {fieldErrors.governorateRates && <p className="text-xs font-medium text-danger">{fieldErrors.governorateRates}</p>}
        <div className="grid gap-x-4 gap-y-3 @md:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-6">
          {governorates.map((g) => (
            <MoneyInput
              key={g.code}
              label={textIn(g, locale)}
              currency={currency}
              value={rates[g.code] ?? ""}
              onChange={(value) => setRates((prev) => ({ ...prev, [g.code]: value }))}
              error={fieldErrors[`governorateRates.${g.code}`]}
              placeholder={defaultRate.trim() || "—"}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="flex items-center gap-1.5 text-sm font-medium text-ink">
          {t.areas}
          <HelpMark>{t.areasHint}</HelpMark>
        </legend>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={areasOnly} onChange={(e) => setAreasOnly(e.target.checked)} />
          {t.areasOnly}
        </label>
        {areasOnly && (
          <div className="grid gap-x-4 gap-y-2 @md:grid-cols-2 @2xl:grid-cols-3 @4xl:grid-cols-4 @6xl:grid-cols-6">
            {governorates.map((g) => (
              <label key={g.code} className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={served.includes(g.code)}
                  onChange={(e) =>
                    setServed((prev) => (e.target.checked ? [...prev, g.code] : prev.filter((code) => code !== g.code)))
                  }
                />
                {textIn(g, locale)}
              </label>
            ))}
          </div>
        )}
        {fieldErrors.servedGovernorates && <p className="text-xs font-medium text-danger">{fieldErrors.servedGovernorates}</p>}
        <p className="text-xs text-ink-soft">{t.minimumNote}</p>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="flex items-center gap-1.5 text-sm font-medium text-ink">
          {t.pickup}
          <HelpMark>{t.pickupHint}</HelpMark>
        </legend>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={pickup.enabled} onChange={(e) => setPickup({ ...pickup, enabled: e.target.checked })} />
          {t.pickupOn}
        </label>
        {pickup.enabled && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.pickupAddress} error={fieldErrors["storePickup.address"]}>
              {({ id, ...aria }) => (
                <input
                  id={id}
                  {...aria}
                  maxLength={300}
                  value={pickup.address}
                  onChange={(e) => setPickup({ ...pickup, address: e.target.value })}
                  className="w-full rounded-md border border-line bg-paper-raised px-3 py-2 text-sm text-ink"
                />
              )}
            </Field>
            <Field label={t.pickupPhone} error={fieldErrors["storePickup.phone"]}>
              {({ id, ...aria }) => (
                <input
                  id={id}
                  {...aria}
                  dir="ltr"
                  inputMode="tel"
                  maxLength={32}
                  value={pickup.phone}
                  onChange={(e) => setPickup({ ...pickup, phone: e.target.value })}
                  className="w-full rounded-md border border-line bg-paper-raised px-3 py-2 text-sm text-ink"
                />
              )}
            </Field>
            <Field label={t.pickupNote} error={fieldErrors["storePickup.note"]} className="sm:col-span-2">
              {({ id, ...aria }) => (
                <input
                  id={id}
                  {...aria}
                  maxLength={300}
                  value={pickup.note}
                  onChange={(e) => setPickup({ ...pickup, note: e.target.value })}
                  className="w-full rounded-md border border-line bg-paper-raised px-3 py-2 text-sm text-ink"
                />
              )}
            </Field>
          </div>
        )}
      </fieldset>

      <p className="text-xs text-ink-soft">{settings.pricingMode === "weight_tiers" ? t.whichPriceTiers : t.whichPrice}</p>
      <p className="text-xs text-ink-soft">{t.productNote}</p>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? t.saving : t.save}
        </Button>
      </div>
    </form>
  );
}
