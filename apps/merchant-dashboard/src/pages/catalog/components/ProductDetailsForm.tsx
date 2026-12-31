import { useRef, useState, type FormEvent } from "react";
import { Alert, Button, Card, CardContent, cn } from "@store-builder/ui";
import {
  isApiErrorCode,
  type CreateProductPayload,
  type Product,
  type ProductMedia,
  type ProductShippingMode,
  type ProductStatus,
  type ProductType,
} from "@store-builder/api-client";
import { HelpMark } from "@/components/HelpMark";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { getFieldErrors } from "@/lib/errors";
import { useErrorMessage } from "@/lib/errorMessages";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { majorToMinor, minorToMajorInput } from "@/lib/format";
import { AI_ENABLED } from "@/lib/features";
import { AiDescriptionButton } from "./AiDescriptionButton";
import { isVideoMedia } from "./ProductVideoSection";
import { useT, fmt, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { Field, TextField } from "@/components/Field";
import { ToneIcon } from "@/components/IconTile";
import { MoneyInput } from "@/components/MoneyInput";
import { WeightInput } from "@/components/WeightInput";
import { kgInputToGrams } from "@/lib/weight";
import { Textarea } from "@/components/Textarea";
import { Select } from "@/components/Select";
import { IconProduct, IconTag } from "@/components/icons";
import { useCatalogLabels } from "../catalogLabels";
import { ProductImagesSection } from "./ProductImagesSection";
import { SectionSaveBar } from "../product/saveQueue";

const STATUSES: ProductStatus[] = ["draft", "active", "archived"];
const TYPES: ProductType[] = ["physical", "digital", "service"];
const SHIPPING_MODES: ProductShippingMode[] = ["standard", "free", "extra_fee"];

const STRINGS = {
  en: {
    basics: "Basics",
    name: "Name",
    namePlaceholder: "Product name",
    description: "Description",
    descriptionPlaceholder: "Describe your product: material, size, what's included",
    status: "Status",
    status_activeHint: "Shoppers see it in your store.",
    status_draftHint: "Only you see it. Choose Active to sell it.",
    draftNote: "This product is a draft: shoppers cannot see it.",
    publishNow: "Show it in the store",
    publishedToast: "The product is in your store now.",
    type: "Type",
    tags: "Tags",
    tagsHint: "Comma-separated.",
    tagsPlaceholder: "e.g. apparel, summer",
    pricing: "Price and stock",
    pricingHint: "The product's first variant. Add sizes, colours and more variants after it's created.",
    price: "Price",
    compareAt: "Compare-at price",
    compareAtHint: "Optional. Shown struck-through on the storefront.",
    sku: "SKU",
    skuHint: "Optional.",
    skuPlaceholder: "e.g. TSHIRT-01",
    stock: "Initial stock",
    stockHint: "Set once here. Later changes go through Inventory.",
    allowOverselling: "Allow overselling (accept orders past available stock)",
    nameRequired: "Enter a product name.",
    descriptionRequired: "Add a description.",
    imageRequired: "Add at least one product image.",
    priceInvalid: "Enter a valid price (0 or more).",
    compareAtInvalid: "Enter a valid amount, or leave it blank.",
    stockInvalid: "Enter a whole number, 0 or more.",
    stockRequired: "Enter how many you have. 0 shows it as sold out.",
    weight: "Weight",
    weightUnit: "kg",
    weightHint: "Used for shipping price and the courier's package. Leave blank if unknown.",
    weightInvalid: "Enter a weight between 0 and 1000 kg, or leave it blank.",
    skuTaken: "That SKU is already used by another variant.",
    saving: "Saving…",
    uploading: "Uploading images…",
    create: "Create product",
    createdToast: "“{name}” created.",
    savedToast: "Product details saved.",
    shippingMode: "Shipping",
    mode_standard: "Store's shipping prices",
    mode_free: "Free shipping",
    mode_extra_fee: "Store's price plus an extra fee",
    shippingModeHint:
      "An order ships free when every product in it ships free. Mixed with other products, the store's price applies.",
    extraFee: "Extra shipping fee per unit",
    extraFeeHint: "Added to the store's shipping price for every unit of this product in the order.",
    extraFeeInvalid: "Enter an amount greater than 0.",
  },
  ar: {
    basics: "البيانات الأساسية",
    name: "الاسم",
    namePlaceholder: "اسم المنتج",
    description: "الوصف",
    descriptionPlaceholder: "صف منتجك: الخامة، المقاس، محتويات العلبة",
    status: "الحالة",
    status_activeHint: "يراه العملاء في متجرك.",
    status_draftHint: "تراه أنت فقط. اختر «نشط» لتبيعه.",
    draftNote: "هذا المنتج مسودة، ولا يراه العملاء.",
    publishNow: "اعرضه في المتجر",
    publishedToast: "المنتج ظاهر في متجرك الآن.",
    type: "النوع",
    tags: "الوسوم",
    tagsHint: "افصل بينها بفاصلة.",
    tagsPlaceholder: "مثلًا: ملابس، صيفي",
    pricing: "السعر والمخزون",
    pricingHint: "أول متغير للمنتج. أضف المقاسات والألوان والمتغيرات الأخرى بعد إنشائه.",
    price: "السعر",
    compareAt: "السعر قبل الخصم",
    compareAtHint: "اختياري. يظهر مشطوبًا في المتجر.",
    sku: "SKU",
    skuHint: "اختياري.",
    skuPlaceholder: "مثلًا: TSHIRT-01",
    stock: "المخزون المبدئي",
    stockHint: "يُحدد مرة واحدة هنا. أي تغيير لاحق يتم من المخزون.",
    allowOverselling: "السماح بالبيع بعد نفاد المخزون (قبول طلبات تتجاوز المتاح)",
    nameRequired: "أدخل اسم المنتج.",
    descriptionRequired: "أضف وصفًا.",
    imageRequired: "أضف صورة واحدة على الأقل للمنتج.",
    priceInvalid: "أدخل سعرًا صحيحًا (صفر أو أكثر).",
    compareAtInvalid: "أدخل مبلغًا صحيحًا، أو اتركه فارغًا.",
    stockInvalid: "أدخل رقمًا صحيحًا، صفر أو أكثر.",
    stockRequired: "اكتب الكمية المتاحة. الرقم 0 يُظهره كنافد.",
    weight: "الوزن",
    weightUnit: "كجم",
    weightHint: "يُستخدم لحساب سعر الشحن ونوع الشحنة عند شركة الشحن. اتركه فارغًا إذا كان غير معروف.",
    weightInvalid: "أدخل وزنًا بين 0 و1000 كجم، أو اتركه فارغًا.",
    skuTaken: "رمز SKU هذا مستخدم لمتغير آخر.",
    saving: "جارٍ الحفظ…",
    uploading: "جارٍ رفع الصور…",
    create: "إنشاء المنتج",
    createdToast: "تم إنشاء “{name}”.",
    savedToast: "تم حفظ بيانات المنتج.",
    shippingMode: "الشحن",
    mode_standard: "أسعار الشحن في المتجر",
    mode_free: "شحن مجاني",
    mode_extra_fee: "سعر المتجر مع رسوم إضافية",
    shippingModeHint:
      "يُشحن الطلب مجانًا عندما تكون كل منتجاته مجانية الشحن. وإذا ضم منتجات أخرى يُحتسب سعر الشحن في المتجر.",
    extraFee: "رسوم شحن إضافية لكل قطعة",
    extraFeeHint: "تُضاف إلى سعر الشحن في المتجر عن كل قطعة من هذا المنتج في الطلب.",
    extraFeeInvalid: "أدخل مبلغًا أكبر من 0.",
  },
} satisfies Messages;

/** Server field paths for the create payload's `variant` → this form's fields. */
const VARIANT_FIELD: Record<string, string> = {
  "variant.priceAmount": "price",
  "variant.compareAtAmount": "compareAt",
  "variant.sku": "sku",
  "variant.stockOnHand": "stock",
  "variant.weightGrams": "weight",
};

/** The tags typed in the one box, split on an English or an Arabic comma. */
const tagList = (text: string) =>
  text
    .split(/[,،]/)
    .map((tag) => tag.trim())
    .filter(Boolean);

interface Props {
  mode: "create" | "edit";
  product?: Product;
  onCreated?: (product: Product) => void;
  onSaved?: () => void | Promise<void>;
}

export function ProductDetailsForm({ mode, product, onCreated, onSaved }: Props) {
  const t = useT(STRINGS);
  const labels = useCatalogLabels();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const isCreate = mode === "create";

  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  // A new product has all it needs to sell (name, words, picture, price), so it goes on sale unless told otherwise:
  // saved as a draft without a word, the merchant found an empty store.
  const [status, setStatus] = useState<ProductStatus>(product?.status ?? "active");
  const [productType, setProductType] = useState<ProductType>(product?.productType ?? "physical");
  const [tags, setTags] = useState((product?.tags ?? []).join(", "));
  const [shippingMode, setShippingMode] = useState<ProductShippingMode>(product?.shippingMode ?? "standard");
  const [extraFee, setExtraFee] = useState(minorToMajorInput(product?.shippingExtraAmount ?? null));
  // New-product flow: images and the first variant are collected here and
  // sent in the one create payload. Edit mode manages variants in VariantsSection.
  const [media, setMedia] = useState<ProductMedia[]>([]);
  const [imagesUploading, setImagesUploading] = useState(0);
  const [price, setPrice] = useState("");
  const [compareAt, setCompareAt] = useState("");
  const [sku, setSku] = useState("");
  // Starts blank and is asked for: a 0 left there by us put the product in the store already sold out.
  const [stock, setStock] = useState("");
  const [weight, setWeight] = useState("");
  const [allowOverselling, setAllowOverselling] = useState(false);

  const form = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [mediaError, setMediaError] = useState<string | null>(null);

  /** What is saved, as the fields of an edit show it. */
  const saved = {
    name: product?.name ?? "",
    description: product?.description ?? "",
    status: product?.status ?? "active",
    productType: product?.productType ?? "physical",
    tags: (product?.tags ?? []).join(", "),
    shippingMode: product?.shippingMode ?? "standard",
    extraFee: minorToMajorInput(product?.shippingExtraAmount ?? null),
  } as const;
  const dirty =
    !isCreate &&
    (name.trim() !== saved.name.trim() ||
      description.trim() !== saved.description.trim() ||
      status !== saved.status ||
      productType !== saved.productType ||
      tagList(tags).join() !== tagList(saved.tags).join() ||
      shippingMode !== saved.shippingMode ||
      (shippingMode === "extra_fee" && extraFee.trim() !== saved.extraFee));

  // An edit is reported by the page's save bar (saveQueue); a product being made has no bar yet.
  useReportDirty(
    isCreate &&
      !saving &&
      ([name, description, tags, price, compareAt, sku, stock, weight].some((text) => text.trim() !== "") || media.length > 0 || imagesUploading > 0)
  );

  function discard() {
    setName(saved.name);
    setDescription(saved.description);
    setStatus(saved.status);
    setProductType(saved.productType);
    setTags(saved.tags);
    setShippingMode(saved.shippingMode);
    setExtraFee(saved.extraFee);
    setFieldErrors({});
    setFormError(null);
  }

  /** A draft put on sale on its own: what else is being typed in the form stays unsaved. */
  async function publishNow() {
    if (!product || saving) return;
    setSaving(true);
    setFormError(null);
    try {
      await apiClient.updateProduct(workspaceId, product.id, { status: "active" });
      setStatus("active");
      toast.success(t.publishedToast);
      onSaved?.();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;

    // Client-side required-field checks. For a new product: name, description,
    // at least one image and a price. For edits: just name.
    const errs: Record<string, string> = {};
    if (name.trim() === "") errs.name = t.nameRequired;
    if (isCreate && description.trim() === "") errs.description = t.descriptionRequired;
    const missingImage = isCreate && media.length === 0;

    const priceMinor = majorToMinor(price);
    const compareMinor = compareAt.trim() ? majorToMinor(compareAt) : null;
    const stockValue = stock.trim() === "" ? 0 : Number(stock);
    if (isCreate) {
      if (!Number.isFinite(priceMinor) || priceMinor < 0) errs.price = t.priceInvalid;
      if (compareMinor !== null && (!Number.isFinite(compareMinor) || compareMinor < 0))
        errs.compareAt = t.compareAtInvalid;
      if (stock.trim() === "" && !allowOverselling) errs.stock = t.stockRequired;
      else if (!Number.isInteger(stockValue) || stockValue < 0) errs.stock = t.stockInvalid;
      if (Number.isNaN(kgInputToGrams(weight))) errs.weight = t.weightInvalid;
    }
    const weightGrams = kgInputToGrams(weight);
    const extraFeeMinor = shippingMode === "extra_fee" ? majorToMinor(extraFee) : null;
    if (extraFeeMinor !== null && (!Number.isFinite(extraFeeMinor) || extraFeeMinor < 1)) {
      errs.shippingExtraAmount = t.extraFeeInvalid;
    }

    if (Object.keys(errs).length > 0 || missingImage) {
      setFieldErrors(errs);
      setMediaError(missingImage ? t.imageRequired : null);
      setFormError(null);
      return;
    }

    setSaving(true);
    setFormError(null);
    setFieldErrors({});
    setMediaError(null);

    const basics = {
      name: name.trim(),
      description: description.trim(),
      status,
      productType,
      tags: tagList(tags),
      // The fee goes with "extra_fee" only; any other mode clears it server-side.
      shippingMode,
      shippingExtraAmount: extraFeeMinor,
    };

    try {
      if (isCreate) {
        const payload: CreateProductPayload = {
          ...basics,
          media,
          variant: {
            priceAmount: priceMinor,
            ...(compareMinor !== null ? { compareAtAmount: compareMinor } : {}),
            ...(sku.trim() ? { sku: sku.trim() } : {}),
            stockOnHand: stockValue,
            ...(weightGrams !== null && productType === "physical" ? { weightGrams } : {}),
            allowOverselling,
          },
        };
        const created = await apiClient.createProduct(workspaceId, payload);
        toast.success(fmt(t.createdToast, { name: created.product.name }));
        onCreated?.(created.product);
      } else if (product) {
        await apiClient.updateProduct(workspaceId, product.id, basics);
        toast.success(t.savedToast);
        await onSaved?.();
      }
    } catch (err) {
      const fields: Record<string, string> = {};
      for (const [field, message] of Object.entries(getFieldErrors(err))) {
        fields[VARIANT_FIELD[field] ?? field] = message;
      }
      if (isApiErrorCode(err, "DUPLICATE_RESOURCE")) fields.sku = t.skuTaken;
      setFieldErrors(fields);
      setFormError(Object.keys(fields).length === 0 ? errorMessage(err) : null);
    } finally {
      setSaving(false);
    }
  }

  // Where the product stands and how it ships: under the words of a product being edited, beside them on a new one.
  const placement = (
    <>
      <div className={cn("grid gap-4 sm:grid-cols-2", isCreate && "lg:grid-cols-1")}>
        <Field
          label={t.status}
          note={status === "active" ? t.status_activeHint : status === "draft" ? t.status_draftHint : undefined}
          error={fieldErrors.status}
        >
          {({ id, ...aria }) => (
            <Select
              id={id}
              {...aria}
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {labels.status(s)}
                </option>
              ))}
            </Select>
          )}
        </Field>

        <Field label={t.type} error={fieldErrors.productType}>
          {({ id }) => (
            <Select
              id={id}
              value={productType}
              onChange={(e) => setProductType(e.target.value as ProductType)}
            >
              {TYPES.map((type) => (
                <option key={type} value={type}>
                  {labels.type(type)}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </div>

      <TextField
        label={t.tags}
        note={t.tagsHint}
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        error={fieldErrors.tags}
        placeholder={t.tagsPlaceholder}
      />

      <div className={cn("grid gap-4 sm:grid-cols-2", isCreate && "lg:grid-cols-1")}>
        <Field label={t.shippingMode} hint={t.shippingModeHint} error={fieldErrors.shippingMode}>
          {({ id, ...aria }) => (
            <Select
              id={id}
              {...aria}
              value={shippingMode}
              onChange={(e) => setShippingMode(e.target.value as ProductShippingMode)}
            >
              {SHIPPING_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {t[`mode_${mode}`]}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {shippingMode === "extra_fee" && (
          <MoneyInput
            label={t.extraFee}
            required
            value={extraFee}
            onChange={setExtraFee}
            error={fieldErrors.shippingExtraAmount}
            hint={t.extraFeeHint}
          />
        )}
      </div>
    </>
  );

  return (
    <form ref={form} onSubmit={handleSubmit} className="space-y-6">
      <div className={cn(isCreate && "grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]")}>
      <div className="min-w-0 space-y-6">
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
              <ToneIcon icon={IconProduct} tone="teal" />
              {t.basics}
            </h2>
            {product?.status === "draft" && (
              <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-[0.5rem] bg-accent-soft px-4 py-3 text-sm text-ink">
                <span className="min-w-0 flex-1 basis-48">{t.draftNote}</span>
                <Button type="button" size="sm" disabled={saving} onClick={() => void publishNow()}>
                  {t.publishNow}
                </Button>
              </div>
            )}
            {formError && <Alert variant="danger">{formError}</Alert>}

            <TextField
              label={t.name}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={fieldErrors.name}
              placeholder={t.namePlaceholder}
            />

            <Field
              label={t.description}
              required={isCreate}
              error={fieldErrors.description}
            >
              {({ id }) => (
                <Textarea
                  id={id}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.descriptionPlaceholder}
                />
              )}
            </Field>
            {AI_ENABLED && (
              <AiDescriptionButton
                name={name}
                imageUrls={(isCreate ? media : (product?.media ?? [])).filter((m) => !isVideoMedia(m)).map((m) => m.url)}
                onWritten={(output) => {
                  setDescription(output.description);
                  // The merchant's own name is never replaced.
                  if (!name.trim()) setName(output.name);
                }}
              />
            )}

            {!isCreate && placement}
          </div>
        </CardContent>
      </Card>

      {isCreate && (
        <Card>
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
                    <ToneIcon icon={IconTag} tone="green" />
                    {t.pricing}
                  </h2>
                  <HelpMark>{t.pricingHint}</HelpMark>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <MoneyInput
                  label={t.price}
                  required
                  value={price}
                  onChange={setPrice}
                  error={fieldErrors.price}
                />
                <MoneyInput
                  label={t.compareAt}
                  value={compareAt}
                  onChange={setCompareAt}
                  error={fieldErrors.compareAt}
                  hint={t.compareAtHint}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={t.sku}
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  error={fieldErrors.sku}
                  placeholder={t.skuPlaceholder}
                />
                <TextField
                  label={t.stock}
                  required={!allowOverselling}
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  error={fieldErrors.stock}
                  hint={t.stockHint}
                />
              </div>

              {productType === "physical" && (
                <WeightInput
                  label={t.weight}
                  unit={t.weightUnit}
                  value={weight}
                  onChange={setWeight}
                  error={fieldErrors.weight}
                  hint={t.weightHint}
                  className="sm:max-w-[calc(50%-0.5rem)]"
                />
              )}

              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={allowOverselling}
                  onChange={(e) => setAllowOverselling(e.target.checked)}
                />
                {t.allowOverselling}
              </label>
            </div>
          </CardContent>
        </Card>
      )}

      {isCreate && (
        <ProductImagesSection
          mode="create"
          value={media}
          onChange={setMedia}
          error={mediaError ?? undefined}
          onUploadingChange={setImagesUploading}
        />
      )}

      </div>
      {isCreate && (
        <Card>
          <CardContent className="space-y-4 pt-6">{placement}</CardContent>
        </Card>
      )}
      </div>

      {isCreate ? (
        <div className="flex justify-end">
          <Button type="submit" disabled={saving || imagesUploading > 0}>
            {saving ? t.saving : imagesUploading > 0 ? t.uploading : t.create}
          </Button>
        </div>
      ) : (
        <SectionSaveBar
          section={t.basics}
          dirty={dirty}
          saving={saving}
          error={formError ?? Object.values(fieldErrors).find(Boolean) ?? null}
          onSave={() => form.current?.requestSubmit()}
          onDiscard={discard}
        />
      )}
    </form>
  );
}
