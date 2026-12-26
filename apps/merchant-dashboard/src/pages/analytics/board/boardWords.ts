import type { BoardMetric, ExploreBy } from "./boardMetrics";
import type { ReportsBoardDimension } from "@store-builder/api-client";
import { getIntlLocale, fmt, useLocale, useT, textIn, type Locale, type Messages } from "@/i18n/LocaleContext";
import { placeName } from "@/lib/format";
import { providerName } from "@/lib/providers";
import { governorateName } from "../visitors/visitorsStrings";

/** The numbers, the ways to split them and the names of their rows, shared by the board and the explorer. */
export const BOARD_WORDS = {
  en: {
    totalSales: "Total sales",
    grossSales: "Gross sales",
    netSales: "Net sales",
    discounts: "Discounts",
    cancelledSales: "Cancelled orders",
    returnedSales: "Returned orders",
    refunds: "Refunds",
    shipping: "Shipping charged",
    taxes: "Taxes",
    otherCharges: "Other charges",
    deliveredSales: "Delivered sales",
    orders: "Orders",
    ordersFulfilled: "Orders shipped",
    averageOrderValue: "Average order value",
    sessions: "Sessions",
    conversionRate: "Conversion rate",
    units: "Units sold",
    deliveryRate: "Delivery rate",
    returnRate: "Return rate",
    returningCustomerRate: "Returning customer rate",
    newCustomers: "New customers",
    returningCustomers: "Returning customers",
    abandonedCheckouts: "Abandoned checkouts",
    by_time: "Date",
    by_channel: "Sales channel",
    by_product: "Product",
    by_governorate: "Governorate",
    by_payment: "Payment method",
    by_carrier: "Shipping company",
    by_stage: "Order stage",
    by_device: "Device",
    by_location: "Visitor location",
    by_landing: "Landing page",
    by_referrer: "Referrer",
    by_source: "Campaign source",
    by_social: "Social network",
    store: "Store",
    funnel: "Funnel",
    manual: "Added by hand",
    api: "API",
    import: "Import",
    upsell: "Upsell",
    pos: "Point of sale",
    home: "Home page",
    direct: "Direct",
    unknown: "Unknown",
    mobile: "Mobile",
    desktop: "Desktop",
    laptop: "Laptop",
    tablet: "Tablet",
    cod: "Cash on delivery",
    card: "Card",
    wallet: "Wallet",
    valu: "valU installments",
    kiosk: "Kiosk (Aman / Masary)",
    bank_transfer: "Bank transfer",
    cash: "Cash",
    awaiting_payment: "Awaiting payment",
    pending_confirmation: "To confirm",
    needs_follow_up: "Needs follow-up",
    ready_to_ship: "Ready to ship",
    shipped: "Shipped",
    out_for_delivery: "Out for delivery",
    delivery_failed: "Delivery failed",
    delivered: "Delivered",
    returned: "Returned",
    cancelled: "Cancelled",
    instagram: "Instagram",
    facebook: "Facebook",
    tiktok: "TikTok",
    snapchat: "Snapchat",
    whatsapp: "WhatsApp",
    telegram: "Telegram",
    x: "X",
    threads: "Threads",
    youtube: "YouTube",
    pinterest: "Pinterest",
    linkedin: "LinkedIn",
    reddit: "Reddit",
  },
  ar: {
    totalSales: "إجمالي المبيعات",
    grossSales: "المبيعات قبل الخصم",
    netSales: "صافي المبيعات",
    discounts: "الخصومات",
    cancelledSales: "الطلبات الملغية",
    returnedSales: "الطلبات المرتجعة",
    refunds: "المبالغ المستردة",
    shipping: "رسوم الشحن",
    taxes: "الضرائب",
    otherCharges: "رسوم أخرى",
    deliveredSales: "المبيعات المُسلَّمة",
    orders: "الطلبات",
    ordersFulfilled: "الطلبات المشحونة",
    averageOrderValue: "متوسط قيمة الطلب",
    sessions: "الزيارات",
    conversionRate: "معدل التحويل",
    units: "القطع المباعة",
    deliveryRate: "نسبة التسليم",
    returnRate: "نسبة المرتجعات",
    returningCustomerRate: "نسبة العملاء العائدين",
    newCustomers: "عملاء جدد",
    returningCustomers: "عملاء عائدون",
    abandonedCheckouts: "طلبات غير مكتملة",
    by_time: "التاريخ",
    by_channel: "قناة البيع",
    by_product: "المنتج",
    by_governorate: "المحافظة",
    by_payment: "طريقة الدفع",
    by_carrier: "شركة الشحن",
    by_stage: "مرحلة الطلب",
    by_device: "الجهاز",
    by_location: "مكان الزائر",
    by_landing: "صفحة الدخول",
    by_referrer: "الموقع المُحيل",
    by_source: "مصدر الحملة",
    by_social: "الشبكة الاجتماعية",
    store: "المتجر",
    funnel: "مسار البيع",
    manual: "مضاف يدويًا",
    api: "API",
    import: "استيراد",
    upsell: "عرض إضافي",
    pos: "نقطة البيع",
    home: "الصفحة الرئيسية",
    direct: "مباشر",
    unknown: "غير معروف",
    mobile: "هاتف",
    desktop: "كمبيوتر",
    laptop: "لابتوب",
    tablet: "تابلت",
    cod: "الدفع عند الاستلام",
    card: "بطاقة",
    wallet: "محفظة إلكترونية",
    valu: "تقسيط valU",
    kiosk: "الدفع في الكشك (أمان / مصاري)",
    bank_transfer: "تحويل بنكي",
    cash: "نقدًا",
    awaiting_payment: "في انتظار الدفع",
    pending_confirmation: "في انتظار التأكيد",
    needs_follow_up: "تحتاج متابعة",
    ready_to_ship: "جاهزة للشحن",
    shipped: "تم الشحن",
    out_for_delivery: "خرجت للتوصيل",
    delivery_failed: "فشل التوصيل",
    delivered: "تم التسليم",
    returned: "مرتجعة",
    cancelled: "ملغية",
    instagram: "إنستجرام",
    facebook: "فيسبوك",
    tiktok: "تيك توك",
    snapchat: "سناب شات",
    whatsapp: "واتساب",
    telegram: "تيليجرام",
    x: "X",
    threads: "ثريدز",
    youtube: "يوتيوب",
    pinterest: "بنترست",
    linkedin: "لينكدإن",
    reddit: "ريديت",
  },
} satisfies Messages;

// How the ads tag the two biggest: utm_source=ig, utm_source=fb.
const SAME: Record<string, string> = { ig: "instagram", fb: "facebook" };

const TITLES = {
  en: { by: "{metric} by {by}", time: "{metric} over time" },
  ar: { by: "{metric} حسب {by}", time: "{metric} على مدار الفترة" },
};

/** An explorer report's name: «نسبة التسليم حسب شركة الشحن». */
export function exploreTitle(locale: Locale, metric: BoardMetric, by: ExploreBy): string {
  const words = textIn(BOARD_WORDS, locale);
  return fmt(by === "time" ? textIn(TITLES, locale).time : textIn(TITLES, locale).by, { metric: words[metric], by: words[`by_${by}`] });
}

type Word = keyof (typeof BOARD_WORDS)["en"];

/** The name of a dimension's row, in the dashboard's language; a value nobody named is shown as it is. */
export function useRowName() {
  const t = useT(BOARD_WORDS);
  const { locale } = useLocale();
  return (by: ReportsBoardDimension, row: { key: string | null; name?: string }): string => {
    const key = row.key;
    if (!key) return t.unknown;
    if (by === "product") return row.name || key;
    if (by === "governorate") return placeName(key);
    if (by === "location") {
      // A visit has a governorate's code, or the country's where that is all that is known.
      if (/^[A-Z]{2}$/.test(key)) return new Intl.DisplayNames(locale === "ar" ? "ar" : getIntlLocale(), { type: "region" }).of(key) ?? key;
      return governorateName(key, locale, key);
    }
    if (by === "landing" && key === "/") return t.home;
    if (by === "carrier") return providerName(key);
    if (by === "landing") return key;
    const word = SAME[key.toLowerCase()] ?? key;
    return Object.prototype.hasOwnProperty.call(t, word) ? t[word as Word] : key;
  };
}
