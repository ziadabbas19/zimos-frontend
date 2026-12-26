import {
  IconActivity,
  IconBoxes,
  IconCart,
  IconCash,
  IconChart,
  IconCheck,
  IconClock,
  IconCustomers,
  IconDevices,
  IconFunnels,
  IconGlobe,
  IconLink,
  IconLostOrders,
  IconMap,
  IconOrders,
  IconPage,
  IconPercent,
  IconProducts,
  IconReceipt,
  IconReturns,
  IconShare,
  IconShipping,
  IconStore,
  IconMilestone,
  IconUserAdd,
  IconWallet,
  type IconComponent,
} from "@/components/icons";
import type { Locale } from "@/i18n/LocaleContext";
import { PAYMENT_DISPUTES_ENABLED, POS_ENABLED } from "@/lib/features";
import type { RowEntry } from "@/pages/home/shortcutCatalog";
import { exploreLink } from "./boardMetrics";

/**
 * Every card the Analytics board can hold.
 *
 * The id is what the server stores (memberships.analytics_board), so it never
 * changes; the server's own list (backend analytics/board/boardCards.js) names
 * the same ids and refuses any other, and board.test.tsx keeps the two in step.
 */
/** "reports": any other report kept as a card (boardLayout.ts), none of them in this list. */
export type BoardCategory = "numbers" | "sales" | "finance" | "acquisition" | "behaviour" | "customers" | "orders" | "stock" | "reports";

export interface BoardCardDef {
  id: string;
  category: BoardCategory;
  icon: IconComponent;
  title: Record<Locale, string>;
  /** The report behind the card. */
  to?: string;
  /** Two columns of the board's three. */
  wide?: boolean;
}

const card = (id: string, category: BoardCategory, icon: IconComponent, en: string, ar: string, to?: string, wide?: boolean): BoardCardDef => ({
  id,
  category,
  icon,
  title: { en, ar },
  to,
  wide,
});

const DELIVERY = "/analytics?tab=delivery";
const CUSTOMERS = "/analytics?tab=customers";
const LOST = "/abandoned-carts";

export const BOARD_CATALOG: readonly BoardCardDef[] = [
  card("kpi_gross_sales", "numbers", IconCash, "Gross sales", "المبيعات قبل الخصم", exploreLink("grossSales", "time")),
  card("kpi_returning_rate", "numbers", IconCustomers, "Returning customer rate", "نسبة العملاء العائدين", exploreLink("returningCustomerRate", "time")),
  card("kpi_orders_fulfilled", "numbers", IconShipping, "Orders shipped", "الطلبات المشحونة", exploreLink("ordersFulfilled", "time")),
  card("kpi_orders", "numbers", IconOrders, "Orders", "الطلبات", exploreLink("orders", "time")),
  card("kpi_delivered_sales", "numbers", IconWallet, "Delivered sales", "المبيعات المُسلَّمة", exploreLink("deliveredSales", "time")),
  card("kpi_confirmation_rate", "numbers", IconCheck, "Confirmation rate", "نسبة التأكيد", DELIVERY),
  card("kpi_delivery_rate", "numbers", IconMilestone, "Delivery rate", "نسبة التسليم", DELIVERY),
  card("kpi_return_rate", "numbers", IconReturns, "Return rate", "نسبة المرتجعات", DELIVERY),
  card("kpi_total_sales", "numbers", IconCash, "Total sales", "إجمالي المبيعات", exploreLink("totalSales", "time")),
  card("kpi_net_sales", "numbers", IconCash, "Net sales", "صافي المبيعات", exploreLink("netSales", "time")),
  card("kpi_average_order_value", "numbers", IconReceipt, "Average order value", "متوسط قيمة الطلب", exploreLink("averageOrderValue", "time")),
  card("kpi_sessions", "numbers", IconActivity, "Sessions", "الزيارات", exploreLink("sessions", "time")),
  card("kpi_conversion_rate", "numbers", IconPercent, "Conversion rate", "معدل التحويل", exploreLink("conversionRate", "time")),
  card("kpi_units_sold", "numbers", IconProducts, "Units sold", "القطع المباعة", exploreLink("units", "product")),
  card("kpi_new_customers", "numbers", IconUserAdd, "New customers", "عملاء جدد", CUSTOMERS),
  card("kpi_abandoned_checkouts", "numbers", IconLostOrders, "Abandoned checkouts", "طلبات غير مكتملة", LOST),

  card("sales_over_time", "sales", IconChart, "Total sales over time", "إجمالي المبيعات على مدار الفترة", exploreLink("totalSales", "time"), true),
  card("sales_breakdown", "sales", IconReceipt, "Total sales breakdown", "تفصيل إجمالي المبيعات"),
  card("sales_by_channel", "sales", IconStore, "Total sales by sales channel", "المبيعات حسب قناة البيع", exploreLink("totalSales", "channel")),
  card("average_order_value_over_time", "sales", IconChart, "Average order value over time", "متوسط قيمة الطلب على مدار الفترة", exploreLink("averageOrderValue", "time")),
  card("sales_by_product", "sales", IconProducts, "Total sales by product", "المبيعات حسب المنتج", exploreLink("totalSales", "product")),
  card("sessions_over_time", "behaviour", IconActivity, "Sessions over time", "الزيارات على مدار الفترة", exploreLink("sessions", "time")),
  card("conversion_over_time", "behaviour", IconPercent, "Conversion rate over time", "معدل التحويل على مدار الفترة", exploreLink("conversionRate", "time")),
  card("conversion_breakdown", "behaviour", IconFunnels, "Conversion rate breakdown", "مراحل التحويل"),
  card("sessions_by_device", "behaviour", IconDevices, "Sessions by device", "الزيارات حسب الجهاز", exploreLink("sessions", "device")),
  card("sessions_by_location", "acquisition", IconGlobe, "Sessions by location", "الزيارات حسب المكان", exploreLink("sessions", "location")),
  card("sales_by_social", "acquisition", IconShare, "Total sales by social network", "المبيعات حسب الشبكة الاجتماعية", exploreLink("totalSales", "social")),
  card("customer_cohorts", "customers", IconCustomers, "Customers who came back, by month", "العملاء العائدون حسب شهر أول طلب", CUSTOMERS, true),
  card("sessions_by_landing", "behaviour", IconPage, "Sessions by landing page", "الزيارات حسب صفحة الدخول", exploreLink("sessions", "landing")),
  card("sessions_by_social", "acquisition", IconShare, "Sessions by social network", "الزيارات حسب الشبكة الاجتماعية", exploreLink("sessions", "social")),
  card("sales_by_referrer", "acquisition", IconLink, "Total sales by referrer", "المبيعات حسب الموقع المُحيل", exploreLink("totalSales", "referrer")),
  card("sessions_by_referrer", "acquisition", IconLink, "Sessions by referrer", "الزيارات حسب الموقع المُحيل", exploreLink("sessions", "referrer")),
  card("marketing_channels", "acquisition", IconMilestone, "Marketing channel performance", "أداء قنوات التسويق", exploreLink("totalSales", "source"), true),
  card("sales_by_governorate", "orders", IconMap, "Total sales by governorate", "المبيعات حسب المحافظة", exploreLink("totalSales", "governorate")),
  card("sell_through", "stock", IconBoxes, "Products by sell-through rate", "نسبة بيع المخزون حسب المنتج", exploreLink("units", "product")),
  card("sales_by_payment", "sales", IconWallet, "Total sales by payment method", "المبيعات حسب طريقة الدفع", exploreLink("totalSales", "payment")),
  card("new_and_returning", "customers", IconUserAdd, "New and returning customer sales", "مبيعات العملاء الجدد والعائدين", CUSTOMERS),
  card("orders_heatmap", "orders", IconClock, "When orders come in", "متى تأتي الطلبات", undefined, true),
  card("lost_orders", "orders", IconCart, "Lost orders", "الطلبات المفقودة", LOST),
  card("payment_disputes", "finance", IconReturns, "Payment disputes", "نزاعات الدفع", "/disputes"),
  card("pos_sales", "sales", IconStore, "Point of sale sales", "مبيعات نقطة البيع", "/analytics/list/pos_sales_by_location"),
]
  // Chargebacks and the till only while their switches are on (lib/features).
  .filter((def) => def.id !== "payment_disputes" || PAYMENT_DISPUTES_ENABLED)
  .filter((def) => def.id !== "pos_sales" || POS_ENABLED);

const BY_ID = new Map<string, BoardCardDef>(BOARD_CATALOG.map((def) => [def.id, def]));

/** The cards of a stored board, in order. An id this build does not know is left out. */
export const cardsOf = (ids: readonly string[]): BoardCardDef[] => ids.flatMap((id) => BY_ID.get(id) ?? []);
export const isNumber = (def: BoardCardDef) => def.category === "numbers";

const CATEGORY_ORDER: BoardCategory[] = ["numbers", "sales", "finance", "behaviour", "acquisition", "customers", "orders", "stock", "reports"];
const CATEGORY_LABELS: Record<Locale, Record<BoardCategory, string>> = {
  en: { numbers: "Numbers on top", sales: "Sales", finance: "Money", behaviour: "Behaviour", acquisition: "Where visitors come from", customers: "Customers", orders: "Orders", stock: "Stock", reports: "All other reports" },
  ar: { numbers: "الأرقام العلوية", sales: "المبيعات", finance: "الأموال", behaviour: "سلوك الزوار", acquisition: "مصادر الزيارات", customers: "العملاء", orders: "الطلبات", stock: "المخزون", reports: "باقي التقارير" },
};
export const BOARD_CATEGORIES = { order: CATEGORY_ORDER, labels: CATEGORY_LABELS };

/** The catalogue as the arranging editor lists it. */
export const BOARD_ENTRIES: readonly RowEntry[] = BOARD_CATALOG.map(({ id, icon, title, category }) => ({
  id,
  icon,
  title,
  category,
  search: { titles: [title.en, title.ar] },
}));
