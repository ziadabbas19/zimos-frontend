import { useState, type FormEvent } from "react";
import { Alert, Button } from "@store-builder/ui";
import {
  isApiErrorCode,
  type CreateVariantPayload,
  type UpdateVariantPayload,
  type Variant,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { getFieldErrors } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { majorToMinor, minorToMajorInput, formatOptions } from "@/lib/format";
import { TextField, Field } from "@/components/Field";
import { MoneyInput } from "@/components/MoneyInput";
import { WeightInput } from "@/components/WeightInput";
import { gramsToKgInput, kgInputToGrams } from "@/lib/weight";
import { Select } from "@/components/Select";
import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { useCatalogLabels } from "../catalogLabels";
import { ImageField } from "@/pages/website/editor/ImageField";
import { colourWord, looksLikeColours } from "./OptionRenameDialog";

const STRINGS = {
  en: {
    sku: "SKU",
    price: "Price",
    cost: "Cost",
    optional: "Optional.",
    compareAt: "Compare-at price",
    compareAtHint: "Optional. Shown struck-through on the storefront.",
    stock: "Initial stock",
    stockHint: "Set once here. Later changes go through Inventory.",
    options: "Option values",
    optionsHint: "e.g. Size=M, Color=Red",
    optionsColour: "The value is a colour: name the option “{word}” instead of “{name}”",
    optionsInvalid: "Write each one as name=value. Not understood: {text}",
    stockLine: "Stock: {onHand} on hand",
    reserved: ", {reserved} reserved",
    managedInInventory: ", managed in Inventory.",
    optionsLine: "Options: {options}",
    status: "Status",
    allowOverselling: "Allow overselling (accept orders past available stock)",
    priceInvalid: "Enter a valid price (0 or more).",
    stockInvalid: "Enter a whole number, 0 or more.",
    stockRequired: "Enter how many you have. 0 shows it as sold out.",
    costInvalid: "Enter a valid cost, or leave it blank.",
    compareAtInvalid: "Enter a valid amount, or leave it blank.",
    weight: "Weight",
    weightUnit: "kg",
    weightHint: "Used for shipping price and the courier's package. Leave blank if unknown.",
    image: "Variant image",
    imageHint: "Optional. Shown on the product page when this variant is chosen, and in the cart.",
    weightInvalid: "Enter a weight between 0 and 1000 kg, or leave it blank.",
    skuTaken: "That SKU is already used by another variant.",
    cancel: "Cancel",
    saving: "Saving…",
    save: "Save variant",
    add: "Add variant",
    addAnother: "Add, then another",
    addedAnother: "{options} added. Write the next one.",
  },
  ar: {
    sku: "SKU",
    price: "السعر",
    cost: "التكلفة",
    optional: "اختياري.",
    compareAt: "السعر قبل الخصم",
    compareAtHint: "اختياري. يظهر مشطوبًا في المتجر.",
    stock: "المخزون المبدئي",
    stockHint: "يُحدد مرة واحدة هنا. أي تغيير لاحق يتم من المخزون.",
    options: "قيم الخيارات",
    optionsHint: "مثال: المقاس=M، اللون=أحمر",
    optionsColour: "القيمة لون: سمّ الخيار «{word}» بدل «{name}»",
    optionsInvalid: "اكتب كل خيار بصيغة الاسم=القيمة. غير مفهوم: {text}",
    stockLine: "المخزون: {onHand} متاح",
    reserved: "، {reserved} محجوز",
    managedInInventory: "، يُدار من المخزون.",
    optionsLine: "الخيارات: {options}",
    status: "الحالة",
    allowOverselling: "السماح بالبيع بعد نفاد المخزون (قبول طلبات تتجاوز المتاح)",
    priceInvalid: "أدخل سعرًا صحيحًا (صفر أو أكثر).",
    stockInvalid: "أدخل رقمًا صحيحًا، صفر أو أكثر.",
    stockRequired: "اكتب الكمية المتاحة. الرقم 0 يُظهره كنافد.",
    costInvalid: "أدخل تكلفة صحيحة، أو اتركها فارغة.",
    compareAtInvalid: "أدخل مبلغًا صحيحًا، أو اتركه فارغًا.",
    weight: "الوزن",
    weightUnit: "كجم",
    weightHint: "يُستخدم لحساب سعر الشحن ونوع الشحنة عند شركة الشحن. اتركه فارغًا إذا كان غير معروف.",
    image: "صورة النسخة",
    imageHint: "اختياري. تظهر في صفحة المنتج عند اختيار هذا المتغير، وفي السلة.",
    weightInvalid: "أدخل وزنًا بين 0 و1000 كجم، أو اتركه فارغًا.",
    skuTaken: "رمز SKU هذا مستخدم لمتغير آخر.",
    cancel: "إلغاء",
    saving: "جارٍ الحفظ…",
    save: "حفظ المتغير",
    add: "إضافة المتغير",
    addAnother: "إضافة ثم متغير آخر",
    addedAnother: "تمت إضافة {options}. اكتب التالي.",
  },
} satisfies Messages;

interface Props {
  productId: string;
  variant?: Variant;
  /** The product's last variant: a new one opens with its prices, weight and option names. */
  like?: Variant;
  /** Added, and the form stays open for the next one. */
  onAdded?: () => void;
  onDone: () => void;
  onCancel: () => void;
}

/**
 * "Size=M, Color=Red" or "المقاس=M، اللون=أحمر" -> its options, and the parts
 * that are not name=value, which used to be dropped without a word.
 */
export function parseOptionValues(input: string): { options: Record<string, string>; bad: string[] } {
  const options: Record<string, string> = {};
  const bad: string[] = [];
  for (const pair of input.split(/[,،]/)) {
    if (!pair.trim()) continue;
    const [k, ...rest] = pair.split("=");
    const key = k.trim();
    const value = rest.join("=").trim();
    if (key && value) options[key] = value;
    else bad.push(pair.trim());
  }
  return { options, bad };
}

/** The same text with one option under another name. */
function renameOption(input: string, from: string, to: string): string {
  return stringifyOptionValues(Object.fromEntries(Object.entries(parseOptionValues(input).options).map(([name, value]) => [name === from ? to : name, value])));
}

function stringifyOptionValues(values: Record<string, string> | undefined): string {
  if (!values) return "";
  return Object.entries(values)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
}

/** "Size=, Color=": the names of the last variant's options, waiting for this one's values. */
const optionNames = (variant: Variant | undefined) =>
  Object.keys(variant?.optionValues ?? {})
    .map((name) => `${name}=`)
    .join(", ");
export function VariantForm({ productId, variant, like, onAdded, onDone, onCancel }: Props) {
  const t = useT(STRINGS);
  const labels = useCatalogLabels();
  const errorMessage = useErrorMessage();
  const workspaceId = useWorkspaceId();
  const isEdit = Boolean(variant);
  const base = variant ?? like;

  const [sku, setSku] = useState(variant?.sku ?? "");
  const [price, setPrice] = useState(minorToMajorInput(base?.priceAmount));
  const [cost, setCost] = useState(minorToMajorInput(base?.costAmount));
  const [compareAt, setCompareAt] = useState(minorToMajorInput(base?.compareAtAmount));
  const [weight, setWeight] = useState(gramsToKgInput(base?.weightGrams));
  // Starts blank and is asked for: a 0 left there by us put a size in the store already sold out.
  const [stock, setStock] = useState("");
  const [options, setOptions] = useState(variant ? stringifyOptionValues(variant.optionValues) : optionNames(like));
  const [allowOverselling, setAllowOverselling] = useState(base?.allowOverselling ?? false);
  const [status, setStatus] = useState<"active" | "archived">(variant?.status ?? "active");
  // The variant's own picture (SPEC §7.2); the Variant type does not name it yet.
  const [imageUrl, setImageUrl] = useState((variant as { imageUrl?: string | null } | undefined)?.imageUrl ?? "");

  const [added, setAdded] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // "الخيار=أحمر": the shopper reads the option's name, so a colour is offered its own.
  const colourOption = Object.entries(parseOptionValues(options).options)
    .filter(([name, value]) => looksLikeColours(name, [value]))
    .map(([name, value]) => ({ name, word: colourWord([value]) }))[0];

  async function submit(another: boolean) {
    if (saving) return;
    setAdded(null);
    setFormError(null);
    setFieldErrors({});

    const priceMinor = majorToMinor(price);
    if (!Number.isFinite(priceMinor) || priceMinor < 0) {
      setFieldErrors({ priceAmount: t.priceInvalid });
      return;
    }
    const costMinor = cost.trim() ? majorToMinor(cost) : null;
    if (costMinor !== null && (!Number.isFinite(costMinor) || costMinor < 0)) {
      setFieldErrors({ costAmount: t.costInvalid });
      return;
    }
    const compareMinor = compareAt.trim() ? majorToMinor(compareAt) : null;
    if (compareMinor !== null && (!Number.isFinite(compareMinor) || compareMinor < 0)) {
      setFieldErrors({ compareAtAmount: t.compareAtInvalid });
      return;
    }
    const weightGrams = kgInputToGrams(weight);
    if (weightGrams !== null && Number.isNaN(weightGrams)) {
      setFieldErrors({ weightGrams: t.weightInvalid });
      return;
    }
    const stockValue = stock.trim() === "" ? 0 : Number(stock);
    if (!isEdit && stock.trim() === "" && !allowOverselling) {
      setFieldErrors({ stockOnHand: t.stockRequired });
      return;
    }
    if (!isEdit && (!Number.isInteger(stockValue) || stockValue < 0)) {
      setFieldErrors({ stockOnHand: t.stockInvalid });
      return;
    }
    const parsed = parseOptionValues(options);
    if (!isEdit && parsed.bad.length > 0) {
      setFieldErrors({ optionValues: fmt(t.optionsInvalid, { text: parsed.bad.join(" · ") }) });
      return;
    }

    setSaving(true);
    try {
      if (isEdit && variant) {
        const payload: UpdateVariantPayload = {
          sku: sku.trim() || null,
          priceAmount: priceMinor,
          costAmount: costMinor,
          compareAtAmount: compareMinor,
          weightGrams,
          allowOverselling,
          status,
          ...{ imageUrl: imageUrl || null },
        };
        await apiClient.updateVariant(workspaceId, variant.id, payload);
      } else {
        const payload: CreateVariantPayload = {
          sku: sku.trim() || null,
          priceAmount: priceMinor,
          costAmount: costMinor,
          compareAtAmount: compareMinor,
          optionValues: parsed.options,
          weightGrams,
          allowOverselling,
          ...{ imageUrl: imageUrl || null },
          stockOnHand: stockValue,
        };
        await apiClient.createVariant(workspaceId, productId, payload);
        if (another) {
          // S, M, L: what they share stays, what tells them apart starts empty.
          setAdded(fmt(t.addedAnother, { options: formatOptions(parsed.options) || sku.trim() || t.add }));
          setSku("");
          setStock("");
          setImageUrl("");
          setOptions(Object.keys(parsed.options).map((name) => `${name}=`).join(", "));
          onAdded?.();
          return;
        }
      }
      onDone();
    } catch (err) {
      const fields = getFieldErrors(err);
      if (isApiErrorCode(err, "DUPLICATE_RESOURCE")) fields.sku = t.skuTaken;
      setFieldErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        void submit(false);
      }}
      className="space-y-4"
    >
      {formError && <Alert variant="danger">{formError}</Alert>}
      {added && <Alert role="status">{added}</Alert>}

      <TextField
        label={t.sku}
        value={sku}
        onChange={(e) => setSku(e.target.value)}
        error={fieldErrors.sku}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <MoneyInput
          label={t.price}
          required
          value={price}
          onChange={setPrice}
          error={fieldErrors.priceAmount}
          currency={variant?.currency ?? "EGP"}
        />
        <MoneyInput
          label={t.cost}
          value={cost}
          onChange={setCost}
          error={fieldErrors.costAmount}
          currency={variant?.currency ?? "EGP"}
        />
      </div>

      <MoneyInput
        label={t.compareAt}
        value={compareAt}
        onChange={setCompareAt}
        error={fieldErrors.compareAtAmount}
        hint={t.compareAtHint}
        currency={variant?.currency ?? "EGP"}
      />

      <WeightInput
        label={t.weight}
        unit={t.weightUnit}
        value={weight}
        onChange={setWeight}
        error={fieldErrors.weightGrams}
        hint={t.weightHint}
      />

      <ImageField label={t.image} hint={t.imageHint} value={imageUrl} onChange={setImageUrl} />

      {!isEdit && (
        <>
          <TextField
            label={t.stock}
            required={!allowOverselling}
            type="number"
            min={0}
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            error={fieldErrors.stockOnHand}
            hint={t.stockHint}
          />
          <TextField
            label={t.options}
            value={options}
            onChange={(e) => setOptions(e.target.value)}
            error={fieldErrors.optionValues}
            note={t.optionsHint}
          />
          {colourOption && (
            <button type="button" className="min-h-11 text-sm font-medium text-primary hover:underline" onClick={() => setOptions(renameOption(options, colourOption.name, colourOption.word))}>
              {fmt(t.optionsColour, colourOption)}
            </button>
          )}
        </>
      )}

      {isEdit && (
        <>
          <div className="rounded-[0.5rem] border border-line bg-paper px-3 py-2 text-sm text-ink-soft">
            {fmt(t.stockLine, { onHand: variant?.stockOnHand ?? 0 })}
            {variant?.reservedStock ? fmt(t.reserved, { reserved: variant.reservedStock }) : ""}
            {t.managedInInventory}
            {formatOptions(variant?.optionValues) && (
              <div className="mt-0.5">
                {fmt(t.optionsLine, { options: formatOptions(variant?.optionValues) })}
              </div>
            )}
          </div>
          <Field label={t.status} error={fieldErrors.status}>
            {({ id }) => (
              <Select
                id={id}
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "archived")}
              >
                <option value="active">{labels.status("active")}</option>
                <option value="archived">{labels.status("archived")}</option>
              </Select>
            )}
          </Field>
        </>
      )}

      <label className="flex items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          checked={allowOverselling}
          onChange={(e) => setAllowOverselling(e.target.checked)}
        />
        {t.allowOverselling}
      </label>

      <div className="flex justify-end gap-3 pt-1">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          {t.cancel}
        </Button>
        {!isEdit && onAdded && (
          <Button type="button" variant="outline" onClick={() => void submit(true)} disabled={saving}>
            {t.addAnother}
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          {saving ? t.saving : isEdit ? t.save : t.add}
        </Button>
      </div>
    </form>
  );
}
