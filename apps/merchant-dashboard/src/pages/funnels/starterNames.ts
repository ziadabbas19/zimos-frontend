import type { Locale } from "@/i18n/LocaleContext";
import type { StarterTemplateId } from "./funnelAdapter";

/** One ready funnel of each look: the ones left out open on the same page as "cod-single". */
export const READY_LOOKS: readonly StarterTemplateId[] = ["cod-single", "home-page", "soft-page"];

/** Starter flows offered when creating a funnel, and on an empty funnel in the editor. */
export const STARTER_TEMPLATE_TEXT: Record<Locale, Record<StarterTemplateId, { name: string; description: string }>> = {
  en: {
    blank: { name: "Blank", description: "Landing → checkout → thank you. Build the rest yourself." },
    "cod-single": { name: "COD single product", description: "One product, cash on delivery, phone-first checkout." },
    "soft-page": { name: "Beauty", description: "Skincare, gifts and home textiles." },
    "home-page": { name: "Home", description: "Furniture and home goods." },
    "cod-upsell": {
      name: "COD product + one-click upsell",
      description: "Product page → cash on delivery checkout → one extra offer → thank you. Pick the upsell's offer in the editor.",
    },
    "upsell-downsell": { name: "Upsell + downsell", description: "Post-purchase offer with a fallback if declined." },
    "lead-magnet": { name: "Lead magnet", description: "Collect a phone number first, sell on the thank-you page." },
  },
  ar: {
    blank: { name: "فارغ", description: "صفحة الهبوط ← صفحة الدفع ← صفحة الشكر. وأكمل الباقي بنفسك." },
    "cod-single": { name: "منتج واحد بالدفع عند الاستلام", description: "منتج واحد، دفع عند الاستلام، وصفحة دفع تبدأ برقم الهاتف." },
    "soft-page": { name: "عناية وجمال", description: "منتجات البشرة والهدايا والمفروشات." },
    "home-page": { name: "أثاث ومنزل", description: "أثاث ومستلزمات المنزل." },
    "cod-upsell": {
      name: "منتج بالدفع عند الاستلام مع عرض إضافي بنقرة",
      description: "صفحة المنتج ← الدفع عند الاستلام ← عرض إضافي ← صفحة الشكر. اختر عرض الخطوة الإضافية من المحرر.",
    },
    "upsell-downsell": { name: "عرض بعد الشراء + عرض بديل", description: "عرض بعد الشراء مع عرض بديل إذا رفضه العميل." },
    "lead-magnet": { name: "جذب العملاء المحتملين", description: "اجمع رقم الهاتف أولًا، ثم اعرض البيع في صفحة الشكر." },
  },
};
