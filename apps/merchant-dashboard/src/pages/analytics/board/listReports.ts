import type { Permission } from "@store-builder/api-client";
import {
  IconActivity,
  IconBoxes,
  IconCash,
  IconChart,
  IconClock,
  IconCustomers,
  IconMap,
  IconMilestone,
  IconOrders,
  IconPercent,
  IconProducts,
  IconReceipt,
  IconReturns,
  IconSearch,
  IconShipping,
  IconStore,
  IconUserAdd,
  IconWallet,
  type IconComponent,
} from "@/components/icons";
import type { Locale } from "@/i18n/LocaleContext";
import { PAYMENT_DISPUTES_ENABLED, POS_ENABLED, STOCK_LOCATIONS_ENABLED } from "@/lib/features";
import type { BoardCategory } from "./cardCatalog";

/**
 * The reports that are a list of their own (backend: analytics/board/listReports.js,
 * which names the same ids). Every one is drawn by ListReportPage from the
 * columns the server answers with; here is what it is called and what explains it.
 */
export type ListCategory = Exclude<BoardCategory, "numbers" | "reports"> | "finance";

export interface ListReportDef {
  id: string;
  category: ListCategory;
  icon: IconComponent;
  title: Record<Locale, string>;
  /** How its numbers are worked out, behind the question mark. */
  note?: Record<Locale, string>;
  /** What the server asks for beside analytics.view. */
  needs?: Permission;
}

const report = (
  id: string,
  category: ListCategory,
  icon: IconComponent,
  en: string,
  ar: string,
  { note, needs }: { note?: [string, string]; needs?: Permission } = {}
): ListReportDef => ({ id, category, icon, title: { en, ar }, note: note && { en: note[0], ar: note[1] }, needs });

const COST: [string, string] = [
  "Sales less what the pieces cost you. Pieces sold before their cost was entered are in a column of their own, never counted as free.",
  "المبيعات ناقص تكلفة القطع. القطع التي بيعت قبل إدخال تكلفتها لها عمود مستقل، ولا تُحسب كأنها بلا تكلفة.",
];
const SPEED: [string, string] = [
  "Three loads in four were at least this good. Google calls a page good when its content shows within 2.5 seconds, it answers a press within 200 milliseconds and its shift is 0.1 or less.",
  "ثلاث مرات فتح من كل أربع كانت بهذه السرعة أو أفضل. تعتبر جوجل الصفحة جيدة إذا ظهر محتواها خلال 2.5 ثانية، واستجابت للضغط خلال 200 مللي ثانية، وكان تحرك محتواها 0.1 أو أقل.",
];
const BUYERS: [string, string] = [
  "Customers who ordered in these dates. Their orders and sales are all they ever bought from you.",
  "عملاء طلبوا في هذه الفترة. الطلبات والمبيعات هي كل ما اشتروه منك منذ البداية.",
];

export const LIST_REPORTS: readonly ListReportDef[] = [
  report("sales_by_order", "sales", IconReceipt, "Sales by order", "المبيعات حسب الطلب", { needs: "orders.view" }),
  report("sales_by_variant", "sales", IconProducts, "Sales by product and its variant", "المبيعات حسب المنتج ومقاسه ولونه"),
  report("sales_by_city", "sales", IconMap, "Sales by city", "المبيعات حسب المدينة"),
  report("sales_by_weekday", "sales", IconClock, "Sales by day of the week", "المبيعات حسب يوم الأسبوع"),
  report("sales_by_kind", "sales", IconPercent, "Sales in bundles, offers and on their own", "المبيعات ضمن باقات وعروض أو بدونها"),
  report("sales_by_bundle", "sales", IconBoxes, "Sales by bundle and offer", "المبيعات حسب الباقة والعرض"),
  report("reversals_over_time", "sales", IconReturns, "Returned sales over time", "المبيعات المرتجعة على مدار الفترة", {
    note: ["On the day the order was placed. The rate is of the orders that were shipped.", "في يوم تقديم الطلب. النسبة من الطلبات التي شُحنت."],
  }),
  report("sales_by_customer", "sales", IconCustomers, "Sales by customer", "المبيعات حسب العميل", { needs: "customers.view" }),
  report("discount_codes", "sales", IconPercent, "Sales by discount code", "المبيعات حسب كود الخصم"),
  // The till's sales only while its switch is on (lib/features).
  ...(POS_ENABLED
    ? [
        report("pos_sales_by_location", "sales", IconStore, "Point of sale sales by location", "مبيعات نقطة البيع حسب المكان", {
          note: [
            "Sales rung up at the till in these dates, by the location they were sold at. Cancelled sales are left out; a refund does not take a sale out.",
            "المبيعات المسجلة في نقطة البيع في هذه الفترة، حسب المكان الذي بيعت فيه. المبيعات الملغاة غير محسوبة، والاسترداد لا يُخرج البيعة.",
          ],
        }),
        report("pos_sales_by_staff", "sales", IconCustomers, "Point of sale sales by staff member", "مبيعات نقطة البيع حسب عضو الفريق", {
          note: [
            "Sales rung up at the till in these dates, by the team member who rang each one up.",
            "المبيعات المسجلة في نقطة البيع في هذه الفترة، حسب عضو الفريق الذي سجّل كل بيعة.",
          ],
        }),
      ]
    : []),

  report("visits_over_time", "behaviour", IconActivity, "Visitors and bounce rate over time", "الزوار ومعدل الارتداد على مدار الفترة", {
    note: ["A bounce is a visit that saw one page and did nothing else.", "الارتداد زيارة شاهدت صفحة واحدة ولم تفعل شيئًا آخر."],
  }),
  report("checkout_over_time", "behaviour", IconChart, "Checkout conversion over time", "إتمام الطلب على مدار الفترة", {
    note: ["Of the visits that began a checkout, how many placed an order.", "من الزيارات التي بدأت إتمام الطلب، كم زيارة انتهت بطلب."],
  }),
  report("searches", "behaviour", IconSearch, "What shoppers search for", "كلمات البحث داخل المتجر", {
    note: ["Each visit counts once for each thing it searched. A low open rate: shoppers looked for it and found nothing to open.", "تُحسب كل زيارة مرة واحدة لكل كلمة بحثت عنها. إذا كانت نسبة فتح المنتجات منخفضة، فالزوار يبحثون ولا يجدون ما يفتحونه."],
  }),
  report("searches_over_time", "behaviour", IconSearch, "Searches and their orders over time", "البحث والطلبات الناتجة عنه على مدار الفترة"),
  report("empty_searches", "behaviour", IconSearch, "Searches that found nothing", "عمليات بحث بلا نتائج", {
    note: [
      "What shoppers asked for and your store does not show. A search that found products the last time is left out.",
      "ما بحث عنه الزوار ولم يجدوه في متجرك. لا تظهر الكلمة هنا إذا وجد آخر بحث عنها منتجات.",
    ],
  }),
  report("visits_by_browser", "behaviour", IconActivity, "Visits by browser", "الزيارات حسب المتصفح"),
  report("speed_over_time", "behaviour", IconClock, "Store speed over time", "سرعة المتجر على مدار الفترة", { note: SPEED }),
  report("speed_by_page", "behaviour", IconClock, "Store speed by page", "سرعة المتجر حسب الصفحة", { note: SPEED }),
  report("speed_by_page_type", "behaviour", IconClock, "Store speed by kind of page", "سرعة المتجر حسب نوع الصفحة", { note: SPEED }),
  report("speed_by_device", "behaviour", IconClock, "Store speed by device", "سرعة المتجر حسب الجهاز", { note: SPEED }),

  report("visits_by_campaign", "acquisition", IconChart, "Visits and sales by campaign", "الزيارات والمبيعات حسب الحملة"),
  report("items_by_source", "acquisition", IconProducts, "Products sold by source", "المنتجات المباعة حسب المصدر"),
  report("channel_paths", "acquisition", IconMilestone, "The way buyers came, visit by visit", "مسار العملاء قبل الشراء", {
    note: [
      "Every source a buyer came from in the 90 days before the order, first to last.",
      "كل مصدر جاء منه العميل خلال 90 يومًا قبل الطلب، من الأول إلى الأخير.",
    ],
  }),
  report("path_to_purchase", "acquisition", IconMilestone, "Visits and days before an order", "الزيارات والأيام قبل الشراء", {
    note: [
      "By where the buyer first came from, in the 90 days before the order. Half of the orders took less, half took more.",
      "حسب أول مصدر جاء منه المشتري خلال 90 يومًا قبل الطلب. نصف الطلبات احتاج أقل من هذا الرقم ونصفها أكثر.",
    ],
  }),

  report("new_customers_over_time", "customers", IconUserAdd, "New and returning customers over time", "العملاء الجدد والعائدون على مدار الفترة"),
  report("customers_by_place", "customers", IconMap, "Customers by governorate", "العملاء حسب المحافظة"),
  report("one_time_customers", "customers", IconCustomers, "Customers who bought once", "عملاء اشتروا مرة واحدة", { needs: "customers.view", note: BUYERS }),
  report("referrals", "customers", IconUserAdd, "Sales from customer referrals", "المبيعات من ترشيحات العملاء", { needs: "customers.view" }),
  report("returning_customers", "customers", IconCustomers, "Customers who came back", "عملاء عادوا للشراء", { needs: "customers.view", note: BUYERS }),

  report("profit_by_product", "finance", IconCash, "Gross profit by product", "مجمل الربح حسب المنتج", { needs: "financial_reports.view", note: COST }),
  report("profit_by_variant", "finance", IconCash, "Gross profit by size and colour", "مجمل الربح حسب المقاس واللون", { needs: "financial_reports.view", note: COST }),
  report("profit_by_order", "finance", IconCash, "Gross profit by order", "مجمل الربح حسب الطلب", { needs: "financial_reports.view", note: COST }),
  report("payments_by_provider", "finance", IconWallet, "Online payments by provider", "المدفوعات الإلكترونية حسب بوابة الدفع", { needs: "financial_reports.view" }),
  report("payments_over_time", "finance", IconWallet, "Online payments over time", "المدفوعات الإلكترونية على مدار الفترة", {
    needs: "financial_reports.view",
    note: ["Net is what was paid, less what was refunded in the same dates.", "الصافي هو المدفوع ناقص ما رُدّ للعملاء في الفترة نفسها."],
  }),
  report("payments_by_order", "finance", IconReceipt, "Online payments by order", "المدفوعات الإلكترونية حسب الطلب", { needs: "financial_reports.view" }),
  report("refunds_over_time", "finance", IconReturns, "Refunds over time", "المبالغ المستردة على مدار الفترة", {
    needs: "financial_reports.view",
    note: ["On the day the money went back, whenever the order was placed.", "في يوم رد المبلغ، أيًا كان تاريخ الطلب."],
  }),
  // Chargebacks only while their switch is on (lib/features).
  ...(PAYMENT_DISPUTES_ENABLED
    ? [
        report("disputes_over_time", "finance", IconReturns, "Payment disputes over time", "نزاعات الدفع على مدار الفترة", {
          needs: "financial_reports.view",
          note: [
            "Opened on the day the bank opened it; won and lost on the day it closed, whenever it opened. Accepted counts as lost: the money stays taken.",
            "المفتوحة في يوم فتح البنك للنزاع، والمكسوبة والمخسورة في يوم إغلاقه أيًا كان يوم فتحه. المقبول يُحسب خسارة: يبقى المبلغ مسحوبًا.",
          ],
        }),
        report("disputes_by_reason", "finance", IconReturns, "Payment disputes by reason", "نزاعات الدفع حسب السبب", {
          needs: "financial_reports.view",
          note: ["The disputes opened in these dates, as each stands today.", "النزاعات المفتوحة في هذه الفترة، بحالة كل منها اليوم."],
        }),
      ]
    : []),
  report("gift_cards_over_time", "finance", IconWallet, "Gift cards issued over time", "بطاقات الهدايا الصادرة على مدار الفترة", { needs: "financial_reports.view" }),
  report("gift_card_balance", "finance", IconWallet, "Outstanding gift card balance", "أرصدة بطاقات الهدايا", { needs: "financial_reports.view" }),
  report("store_credit_changes", "finance", IconWallet, "Store credit changes", "حركات رصيد المتجر", { needs: "customers.view" }),
  report("store_credit_balance", "finance", IconWallet, "Outstanding store credit", "أرصدة المتجر لدى العملاء", { needs: "customers.view" }),

  report("items_over_time", "orders", IconProducts, "Items ordered over time", "القطع المطلوبة على مدار الفترة"),
  report("bought_together", "orders", IconBoxes, "Bought together", "منتجات تُشترى معًا", {
    note: ["The rate: of the first product's orders, how many held the second one too.", "النسبة: من طلبات المنتج الأول، كم طلبًا كان فيه المنتج الثاني."],
  }),
  report("deliveries_over_time", "orders", IconShipping, "Shipped and delivered over time", "الشحن والتسليم على مدار الفترة", {
    note: ["On the day it happened, whenever the order was placed.", "في يوم حدوثه، أيًا كان تاريخ الطلب."],
  }),
  report("order_times_over_time", "orders", IconClock, "Time to confirm, ship and deliver", "مدة التأكيد والشحن والتسليم", {
    note: ["Half of the orders took less than this, half took more.", "نصف الطلبات استغرق أقل من هذه المدة ونصفها أكثر."],
  }),
  report("ship_time_by_hour", "orders", IconClock, "Time to ship by the hour of the order", "مدة الشحن حسب ساعة الطلب", {
    note: ["Half of the orders took less than this, half took more.", "نصف الطلبات استغرق أقل من هذه المدة ونصفها أكثر."],
  }),
  report("carrier_speed", "orders", IconShipping, "Delivery speed by shipping company", "سرعة التسليم حسب شركة الشحن", {
    note: [
      "From the courier's pick-up to the customer's door. Half took less than the first time, nine in ten no longer than the second.",
      "من استلام شركة الشحن حتى العميل. نصف الشحنات أسرع من المدة الأولى، وتسع من كل عشر لم تتجاوز الثانية.",
    ],
  }),
  report("waybills_over_time", "orders", IconShipping, "Shipments with a waybill number", "الشحنات التي لها رقم بوليصة"),
  report("risk_over_time", "orders", IconOrders, "High-risk orders over time", "الطلبات عالية الخطورة على مدار الفترة", {
    note: ["Accepted: orders that were not cancelled or rejected, whatever their risk.", "المقبولة: الطلبات التي لم تُلغَ ولم تُرفض، أيًا كانت خطورتها."],
  }),
  report("risk_levels", "orders", IconOrders, "Orders by risk level", "الطلبات حسب درجة الخطورة"),
  report("returned_products", "orders", IconReturns, "Returned products and why", "المنتجات المرتجعة وأسباب إرجاعها", {
    note: [
      "From the return requests opened in these dates, except those you refused. The share is of the product's own returns.",
      "من طلبات الإرجاع المفتوحة في هذه الفترة، ما عدا المرفوضة. النسبة من مرتجعات المنتج نفسه.",
    ],
  }),
  report("cancel_reasons", "orders", IconReturns, "Why orders are cancelled", "أسباب إلغاء الطلبات"),

  report("abc_products", "stock", IconBoxes, "ABC product analysis", "تصنيف المنتجات ABC", {
    note: [
      "A: the products behind the first 80% of your sales. B: the next 15%. C: the rest.",
      "أ (A): المنتجات التي تصنع أول 80% من مبيعاتك. ب (B): الـ15% التالية. ج (C): الباقي.",
    ],
  }),
  report("units_by_day", "stock", IconBoxes, "Units sold each day by product", "القطع المباعة يوميًا حسب المنتج"),
  report("stock_cover", "stock", IconBoxes, "Days of stock left", "أيام المخزون المتبقية", {
    note: ["If each product keeps selling at the pace of these dates.", "إذا استمر بيع كل منتج بنفس معدل هذه الفترة."],
  }),
  report("stock_over_time", "stock", IconChart, "Stock and its value over time", "المخزون وقيمته على مدار الفترة", {
    needs: "financial_reports.view",
    note: [
      "What was on the shelf as each day, week or month ended. Its value is at the cost entered today.",
      "ما كان في المخزون عند نهاية كل يوم أو أسبوع أو شهر. القيمة محسوبة بالتكلفة المسجلة اليوم.",
    ],
  }),
  report("stock_changes", "stock", IconBoxes, "Stock changes", "حركات المخزون"),
  // Stock locations and transfers only while their switch is on (lib/features).
  ...(STOCK_LOCATIONS_ENABLED
    ? [
        report("stock_by_location", "stock", IconMap, "Stock by location", "المخزون حسب المكان", {
          needs: "financial_reports.view",
          note: [
            "Units at each location as of now, and their value at the cost entered today. The main location holds what is not placed elsewhere or on its way.",
            "القطع في كل مكان الآن، وقيمتها بالتكلفة المسجلة اليوم. المكان الرئيسي يحتوي ما ليس في مكان آخر أو في الطريق.",
          ],
        }),
        report("transfers_over_time", "stock", IconShipping, "Transfers over time", "نقل المخزون على مدار الفترة", {
          note: [
            "Units sent on the day they left, received and lost on the day they were received. Lost: sent and never arrived.",
            "القطع المرسلة في يوم خروجها، والمستلمة والمفقودة في يوم استلامها. المفقود: ما أُرسل ولم يصل.",
          ],
        }),
      ]
    : []),
];

export const LIST_PATH = "/analytics/list";
export const listReport = (id: string | undefined) => LIST_REPORTS.find((def) => def.id === id);
