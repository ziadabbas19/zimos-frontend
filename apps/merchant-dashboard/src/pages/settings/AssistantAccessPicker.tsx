import type { ApiKeyScope } from "@store-builder/api-client";
import { Button } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { Select } from "@/components/Select";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { ACCESS_AREAS, READ_ONLY_ACCESS, fullAccess, levelsOf, type AccessArea, type AccessLevel, type AssistantAccess } from "@/lib/assistantAccess";

export const ACCESS_STRINGS = {
  en: {
    readOnly: "Read only",
    everything: "Allow everything",
    none: "No access",
    read: "Read",
    write: "Read and change",
    draft: "Edit drafts",
    publish: "Edit and publish",
    products: "Products",
    productsHint: "Reads prices, stock, pictures and descriptions. With changes on, it adds products and collections and edits them. It never deletes a product.",
    design: "Store pages",
    designHint: "Edits your store's pages and colours as a draft. With «Edit drafts» you publish them yourself; with «Edit and publish» it can publish them for shoppers too.",
    analytics: "Sales and visitors",
    analyticsHint: "Reads sales, visits, ads, funnels, delivery rates and the ready-made reports, and who is on your store now.",
    profit: "Costs and profit",
    profitHint: "Reads what products, shipping and ads cost you, and your net profit. Without it, no report shows it your profit.",
    orders: "Orders",
    ordersHint: "Reads orders and their stages, and lost orders and why they were lost. Customers' names, phones and addresses stay hidden.",
    discounts: "Discount codes",
    discountsHint: "Reads your codes and how often each was used. With changes on, it adds codes and turns them on and off.",
    shipping: "Shipping prices",
    shippingHint: "Reads the shipping price of each governorate. With changes on, it edits the prices, and shoppers see the new ones right away.",
    reviews: "Reviews",
    reviewsHint: "Reads reviews without who wrote them. With changes on, it shows a review on your store or hides it.",
  },
  ar: {
    readOnly: "قراءة فقط",
    everything: "السماح بكل شيء",
    none: "بدون صلاحية",
    read: "قراءة",
    write: "قراءة وتعديل",
    draft: "تعديل المسودة",
    publish: "تعديل ونشر",
    products: "المنتجات",
    productsHint: "يقرأ الأسعار والمخزون والصور والأوصاف. مع التعديل يضيف المنتجات والتصنيفات ويغيّر بياناتها. لا يحذف أي منتج.",
    design: "صفحات المتجر",
    designHint: "يعدّل صفحات متجرك وألوانه كمسودة. مع «تعديل المسودة» تنشرها أنت، ومع «تعديل ونشر» يمكنه نشرها للعملاء أيضًا.",
    analytics: "المبيعات والزوار",
    analyticsHint: "يقرأ المبيعات والزيارات والإعلانات ومسارات البيع ونسب التوصيل والتقارير الجاهزة، ومن في متجرك الآن.",
    profit: "التكاليف والأرباح",
    profitHint: "يقرأ تكلفة المنتجات والشحن والإعلانات وصافي ربحك. بدون هذه الصلاحية لا يظهر له ربحك في أي تقرير.",
    orders: "الطلبات",
    ordersHint: "يقرأ الطلبات ومراحلها، والطلبات المفقودة وأسبابها. تبقى أسماء العملاء وأرقامهم وعناوينهم مخفية عنه.",
    discounts: "أكواد الخصم",
    discountsHint: "يقرأ أكواد الخصم وعدد مرات استخدامها. مع التعديل يضيف الأكواد ويشغّلها ويوقفها.",
    shipping: "أسعار الشحن",
    shippingHint: "يقرأ سعر الشحن لكل محافظة. مع التعديل يغيّر الأسعار، ويرى العملاء السعر الجديد فورًا.",
    reviews: "التقييمات",
    reviewsHint: "يقرأ التقييمات دون أسماء أصحابها. مع التعديل يُظهر التقييم في متجرك أو يخفيه.",
  },
} satisfies Messages;

interface PickerProps {
  label: string;
  /** The dialog around it already shows the label: this one is for screen readers. */
  hideLabel?: boolean;
  value: AssistantAccess;
  onChange: (next: AssistantAccess) => void;
  /** The scopes the server knows. */
  offered: readonly ApiKeyScope[];
}

/** A level in the merchant's words: pages have drafts and publishing, the rest reading and changing. */
const wordFor = (area: AccessArea, level: AccessLevel) => (area === "design" && level === "read" ? "draft" : area === "design" && level === "write" ? "publish" : level);

/**
 * What an AI assistant may reach, one row for each part of the store
 * (lib/assistantAccess.ts): chosen when it is connected (pages/ConnectAssistantPage)
 * and changed later from the list of assistants (AssistantsPanel).
 */
export function AssistantAccessPicker({ label, hideLabel = false, value, onChange, offered }: PickerProps) {
  const t = useT(ACCESS_STRINGS);
  return (
    <fieldset className="space-y-3">
      <legend className={hideLabel ? "sr-only" : "mb-2 text-sm font-medium text-ink"}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => onChange(READ_ONLY_ACCESS)}>
          {t.readOnly}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange(fullAccess(offered))}>
          {t.everything}
        </Button>
      </div>
      <ul className="divide-y divide-line rounded-md border border-line">
        {ACCESS_AREAS.map((area) => {
          const levels = levelsOf(area, offered);
          // An older server has no tools for this part.
          if (levels.length < 2) return null;
          const id = `assistant-access-${area}`;
          return (
            <li key={area} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-1.5">
                <label htmlFor={id} className="text-sm font-medium text-ink">
                  {t[area]}
                </label>
                <HelpMark>{t[`${area}Hint`]}</HelpMark>
              </div>
              <Select
                id={id}
                className="h-9 w-40 shrink-0 sm:w-44"
                value={value[area]}
                onChange={(e) => onChange({ ...value, [area]: e.target.value as AccessLevel })}
              >
                {levels.map((level) => (
                  <option key={level} value={level}>
                    {t[wordFor(area, level)]}
                  </option>
                ))}
              </Select>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}
