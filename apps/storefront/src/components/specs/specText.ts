import type { SpecKeyName } from "@store-builder/api-client";
import type { Locale } from "@/lib/i18n";
import { AR_PRODUCTS, arCount } from "@/lib/arabicCount";

/**
 * The shopper's wording for product specifications and comparison
 *: the product page's table and «قارن», the compare
 * page, and the specification filters of the product listing. Read with
 * `pickText(SPEC_TEXT, locale)`.
 */
export const SPEC_TEXT = {
  en: {
    title: "Specifications",
    compare: "Compare",
    added: "In your comparison",
    remove: "Remove",
    removeName: (name: string) => `Remove ${name} from the comparison`,
    full: (max: string) => `You can compare up to ${max} products. Remove one to add this.`,
    trayTitle: "Comparing",
    openCompare: (count: string) => `Compare now (${count})`,
    needTwo: "Add one more product to compare.",
    // the compare page
    pageTitle: "Compare products",
    emptyTitle: "Nothing to compare yet",
    emptyBody: "Open a product and choose “Compare”. You can line up to four products side by side.",
    oneBody: "One product is in your comparison. Add at least one more from its page.",
    browse: "Browse products",
    differencesOnly: "Show differences only",
    noSpecs: "These products have no specifications to compare.",
    allSame: "These products have the same specifications.",
    price: "Price",
    spec: "Specification",
    none: "—",
    addToCart: "Add to cart",
    viewProduct: "View product",
    clear: "Clear the comparison",
    loading: "Loading the comparison…",
    failed: "We couldn't load the comparison. Check your connection and try again.",
    retry: "Try again",
    gone: "A product in your comparison is no longer sold. The list was updated.",
    // the listing's filters
    filterTitle: "Filter by specification",
    filterCount: (n: string) => `${n} chosen`,
    resultsTitle: "Products matching your choice",
    /** `shown` is the number as the page writes it, `n` the number itself. */
    resultsCount: (shown: string, n: number) => (n === 1 ? "1 product" : `${shown} products`),
    clearFilters: "Clear the specification filters",
    noMatches: "No product has these specifications.",
    more: "Show more",
    loadingMore: "Loading…",
    filterFailed: "We couldn't load the products. Try again.",
  },
  ar: {
    title: "المواصفات",
    compare: "قارن",
    added: "في المقارنة",
    remove: "إزالة",
    removeName: (name: string) => `إزالة ${name} من المقارنة`,
    full: (max: string) => `يمكنك مقارنة ${max} منتجات كحد أقصى. أزل منتجًا لإضافة هذا.`,
    trayTitle: "قيد المقارنة",
    openCompare: (count: string) => `قارن الآن (${count})`,
    needTwo: "أضف منتجًا آخر للمقارنة.",
    pageTitle: "مقارنة المنتجات",
    emptyTitle: "لا يوجد ما يُقارن بعد",
    emptyBody: "افتح منتجًا واختر «قارن». يمكنك وضع أربعة منتجات جنبًا إلى جنب.",
    oneBody: "في المقارنة منتج واحد. أضف منتجًا آخر على الأقل من صفحته.",
    browse: "تصفح المنتجات",
    differencesOnly: "عرض الاختلافات فقط",
    noSpecs: "ليست لهذه المنتجات مواصفات للمقارنة.",
    allSame: "مواصفات هذه المنتجات متطابقة.",
    price: "السعر",
    spec: "المواصفة",
    none: "—",
    addToCart: "أضف إلى السلة",
    viewProduct: "عرض المنتج",
    clear: "مسح المقارنة",
    loading: "جارٍ تحميل المقارنة…",
    failed: "تعذّر تحميل المقارنة. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.",
    retry: "حاول مرة أخرى",
    gone: "لم يعد أحد منتجات المقارنة يُباع. تم تحديث القائمة.",
    filterTitle: "التصفية بالمواصفات",
    filterCount: (n: string) => `تم اختيار ${n}`,
    resultsTitle: "المنتجات المطابقة لاختيارك",
    resultsCount: (_shown: string, n: number) => arCount(n, { ...AR_PRODUCTS, two: "منتجان" }),
    clearFilters: "مسح فلاتر المواصفات",
    noMatches: "لا يوجد منتج بهذه المواصفات.",
    more: "عرض المزيد",
    loadingMore: "جارٍ التحميل…",
    filterFailed: "تعذّر تحميل المنتجات. حاول مرة أخرى.",
  },
};

export type SpecText = (typeof SPEC_TEXT)["en"];

/** A specification's name in the shopper's language, else in the other one the store wrote. */
export function specName(name: SpecKeyName | null | undefined, locale: Locale): string {
  const ar = name?.ar?.trim() ?? "";
  const en = name?.en?.trim() ?? "";
  return locale === "ar" ? ar || en : en || ar;
}

/** "128 GB": a value with its unit. */
export function specValue(value: string, unit: string | null | undefined): string {
  return unit ? `${value} ${unit}` : value;
}
