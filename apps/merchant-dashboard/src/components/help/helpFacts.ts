import {
  catalogProductSummary,
  dashboardSearch,
  dashboardSetupGuide,
  insightsGetOverview,
  type AssistantAnswer,
  type CatalogProductFilters,
  type OrderStage,
  type Permission,
  type SetupStepKey,
} from "@store-builder/api-client";
import { say, textIn, type Locale } from "@/i18n/LocaleContext";
import { formatCount, rangeWindows, type AnalyticsRange } from "@/lib/analytics";
import { canViewAnalytics } from "@/lib/analyticsAccess";
import { apiClient } from "@/lib/apiClient";
import { formatMoney, formatPercentValue } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { countOf } from "@/lib/plural";
import { SETUP_AT } from "@/lib/appPages";
import { foldText } from "./helpTopics";

/**
 * Questions about the store itself, answered from the same reads its pages
 * make: how much was sold, how many orders wait, what sells best, what is
 * still missing, one order by its number. Each is a kind of question known by
 * its words, so it needs no AI and costs nothing; what is not one of them is
 * left to the written answers, or to the API's assistant where that is on.
 *
 * It only reads, and only what the member's own pages show them.
 */

type Text = Record<Locale, string>;
type FactKind =
  | "summary"
  | "sales"
  | "orders"
  | "visits"
  | "best"
  | "profit"
  | "confirmationRate"
  | "deliveryRate"
  | "pipeline"
  | "stage"
  | "products"
  | "soldOut"
  | "setup"
  | "order";

export interface Fact {
  kind: FactKind;
  range: AnalyticsRange;
  stage?: OrderStage;
  /** The order number asked about. */
  order?: string;
}

/** The kinds counted over a period: "and yesterday?" after one asks it again. */
const OVER_TIME = new Set<FactKind>(["sales", "orders", "visits", "best", "profit", "confirmationRate", "deliveryRate"]);

const latinDigits = (text: string) => text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** A pattern over whole folded words, with the "and" Arabic joins to them: "كام" is found in "وكام طلب", not in "كاميرا". */
const words = (list: string) => new RegExp(`(?:^| )و?(?:${list})(?= |$)`);

const RANGES: readonly [AnalyticsRange, RegExp][] = [
  ["yesterday", words("امبارح|مبارح|امس|yesterday")],
  ["today", words("النهارده|انهارده|النهارد|اليوم|today")],
  ["90d", words("(?:3|ثلاث|تلات|ثلاثه) (?:شهور|اشهر)|3 months|quarter|last 90 days")],
  ["365d", words("السنه|سنه|السنه دي|هذا العام|year|this year")],
  ["30d", words("الشهر|شهر|هالشهر|month|monthly|30 days")],
  ["7d", words("الاسبوع|اسبوع|week|weekly|7 days")],
];
const COUNT = words("كام|كم|عدد|عندي كام|how many|how much|count|number of");
const WHICH = words("ايه|اي|ما|انهي|مين|which|what|show me|وريني|اعرض|قولي");
/** A question of how or why has its answer in the guides, not in a number. */
const HOW = words(
  "ازاي|كيف(?! مبيعات| المبيعات| حال| كانت)|ليه|لماذا|يعني|معني|معناه|بتتحسب|تحسب|ازود|اقلل|ماذا يحدث|ماذا يحصل|هيحصل ايه|how (?:do|to|can|is|should|does)|why|what is|what does|what happens|mean|means|calculated|counted"
);
const ORDER = "طلب|طلبا|طلبات|الطلب|الطلبات|طلباتي|طلبيه|طلبيات|اوردر|اوردرات|الاوردر|الاوردرات|اوردراتي|order|orders";
const ORDERS = words(ORDER);
const SALES = words("مبيعات|المبيعات|مبيعاتي|السيلز|سيلز|بعت|بعنا|بنبيع|ايرادات|ايراداتي|الايرادات|البيع|sales|sold|revenue|sell");
const VISITS = words("زياره|زيارات|الزيارات|زياراتي|زوار|الزوار|زواري|زائر|زائرا|visits|visitors|visit|traffic");
const PRODUCTS = words("منتج|منتجا|منتجات|المنتجات|منتجاتي|صنف|اصناف|product|products|items");
const STORE = words("المتجر|متجر|متجري|الاستور|استور|الموقع|موقعي|الشغل|البيزنس|store|shop|business");

const STAGES: readonly [OrderStage, RegExp][] = [
  ["pending_confirmation", words("تاكيد|التاكيد|للتاكيد|يتاكد|تتاكد|اكده|اكدها|اتصل بيهم|confirm|confirmation|confirming|to confirm")],
  ["needs_follow_up", words("متابعه|المتابعه|للمتابعه|مردوش|follow up")],
  ["ready_to_ship", words("جاهز|جاهزه|جاهزين|للشحن|يتشحن|تتشحن|اشحنه|اشحنها|ready|to ship|be shipped")],
  ["out_for_delivery", words("خرج للتوصيل|out for delivery")],
  ["shipped", words("اتشحن|اتشحنت|مشحون|مشحونه|مع المندوب|في الطريق|تم الشحن|shipped|on the way")],
  ["returned", words("مرتجع|مرتجعات|المرتجع|المرتجعات|رجع|رجعت|returned|returns")],
  ["cancelled", words("ملغي|ملغيه|الملغيه|اتلغي|اتلغت|cancelled|canceled")],
  ["delivered", words("اتسلم|اتسلمت|تسلم|المسلمه|تم التسليم|وصل|وصلت|delivered")],
];

/** "#1024", "طلب 1024", "order ZM-1024", or a number and nothing else. */
function orderNumber(typed: string): string | null {
  const text = latinDigits(typed).trim();
  const code = "((?:[a-z]{1,6}-?)?\\d{3,9})";
  const named = new RegExp(`(?:^|\\s)(?:#\\s*|(?:${ORDER}|أوردر|الأوردر)\\s+(?:رقم\\s+|رقمه\\s+|number\\s+|no\\.?\\s+)?#?\\s*)${code}(?=$|[\\s?؟.,،])`, "i").exec(text);
  if (named) return named[1];
  return /^\d{3,9}[?؟]?$/.test(text) ? text.replace(/\D/g, "") : null;
}

/** The question about the store in a message, or null. `last` is the one asked before it. */
export function factAsked(typed: string, last?: Fact | null): Fact | null {
  const text = foldText(latinDigits(typed));
  if (!text) return null;
  const range = RANGES.find(([, pattern]) => pattern.test(text))?.[0];
  const size = text.split(" ").length;
  if (words("ناقص|ناقصني|ناقصه|ينقص|missing|incomplete|left to set up").test(text) && (STORE.test(text) || size <= 3)) return { kind: "setup", range: "7d" };
  if (HOW.test(text)) return null;
  const order = orderNumber(typed);
  if (order) return { kind: "order", range: "7d", order };

  if (words("رايك|رائك|what do you think|opinion").test(text) && STORE.test(text)) return { kind: "summary", range: "7d" };
  const count = COUNT.test(text);
  const which = WHICH.test(text);
  if (words("نسبه|نسبة|معدل|rate").test(text) && !words("تحويل|التحويل|conversion").test(text)) {
    if (STAGES[0][1].test(text)) return { kind: "confirmationRate", range: range ?? "30d" };
    if (words("تسليم|التسليم|توصيل|التوصيل|استلام|الاستلام|delivery|delivered").test(text)) return { kind: "deliveryRate", range: range ?? "30d" };
    return null;
  }
  if (words("اكتر|اكثر|افضل|احسن|اعلي|best|top|most").test(text) && (PRODUCTS.test(text) || SALES.test(text) || words("بيتباع|بتتباع|مبيعا|بيبيع|selling|seller|sellers").test(text)))
    return { kind: "best", range: range ?? "30d" };
  if (PRODUCTS.test(text) && (count || which) && words("خلص|خلصت|خلصان|خلصانه|نفد|نفدت|نافد|مش موجود|sold out|out of stock|ran out").test(text)) return { kind: "soldOut", range: "7d" };

  if (words("ربح|الربح|ربحي|ارباح|ارباحي|الارباح|كسبت|كسبنا|مكسب|مكسبي|المكسب|profit|earned|earn").test(text) && (count || range || size <= 2)) return { kind: "profit", range: range ?? "30d" };

  const stage = STAGES.find(([, pattern]) => pattern.test(text))?.[0];
  const waiting = words("مستني|مستنيه|مستنيين|ينتظر|تنتظر|منتظر|منتظره|waiting|need|needs|pending").test(text);
  if (ORDERS.test(text) && stage && (count || waiting)) return { kind: "stage", range: "7d", stage };
  if (count && stage && size <= 3) return { kind: "stage", range: "7d", stage };
  if (VISITS.test(text) && (count || range)) return { kind: "visits", range: range ?? "today" };
  if (count && PRODUCTS.test(text) && !SALES.test(text)) return { kind: "products", range: "7d" };
  if (SALES.test(text) && (count || range || size <= 2)) return { kind: "sales", range: range ?? "today" };
  if (ORDERS.test(text) && range) return { kind: "orders", range };
  if (ORDERS.test(text) && count) return { kind: "pipeline", range: "7d" };
  if (STORE.test(text) && words("اخبار|اخباره|عامل ايه|عامل اي|ملخص|حال|وضع|ماشي|summary|doing|going|update").test(text)) return { kind: "summary", range: "today" };
  if (words("ملخص اليوم|ملخص النهارده|اخبار النهارده|اخبار البيع|today s summary").test(text)) return { kind: "summary", range: "today" };

  // "وامبارح؟", "and this month?": the same question over another period.
  if (range && last && OVER_TIME.has(last.kind) && size <= 4) return { ...last, range };
  return null;
}

/** The permission each answer's page asks for. What is missing in the setup is shown to every member on Home. */
const NEEDS: Record<Exclude<FactKind, "setup">, Permission> = {
  summary: "orders.view",
  sales: "analytics.view",
  orders: "analytics.view",
  visits: "analytics.view",
  best: "analytics.view",
  profit: "financial_reports.view",
  confirmationRate: "analytics.view",
  deliveryRate: "analytics.view",
  pipeline: "orders.view",
  stage: "orders.view",
  products: "products.view",
  soldOut: "products.view",
  order: "orders.view",
};

export interface FactReader {
  id: string;
  role?: string | null;
  permissions?: readonly string[] | null;
}

const mayRead = (kind: FactKind, store: FactReader) =>
  kind === "setup" || (hasPermission(store.permissions, NEEDS[kind]) && (NEEDS[kind] !== "analytics.view" || canViewAnalytics(store.role)));

const PERIOD: Record<AnalyticsRange, Text> = {
  today: { en: "today", ar: "اليوم" },
  yesterday: { en: "yesterday", ar: "أمس" },
  "7d": { en: "in the last 7 days", ar: "في آخر 7 أيام" },
  "30d": { en: "in the last 30 days", ar: "في آخر 30 يومًا" },
  "90d": { en: "in the last 90 days", ar: "في آخر 90 يومًا" },
  "365d": { en: "in the last 12 months", ar: "في آخر 12 شهرًا" },
};

const STAGE_NAME: Partial<Record<OrderStage, Text>> = {
  pending_confirmation: { en: "waiting for confirmation", ar: "بانتظار التأكيد" },
  needs_follow_up: { en: "to follow up", ar: "للمتابعة" },
  ready_to_ship: { en: "ready to ship", ar: "جاهزة للشحن" },
  shipped: { en: "shipped", ar: "تم شحنها" },
  out_for_delivery: { en: "out for delivery", ar: "خرجت للتوصيل" },
  delivered: { en: "delivered", ar: "تم تسليمها" },
  returned: { en: "returned", ar: "مرتجعة" },
  cancelled: { en: "cancelled", ar: "ملغاة" },
};

const STEP_NAME: Record<SetupStepKey, Text & { to: string }> = {
  product: { en: "Add your first product", ar: "أضف أول منتج", to: "/catalog/new" },
  website: { en: "Publish your store", ar: "انشر متجرك", to: "/website" },
  payment: { en: "Choose how customers pay", ar: "حدّد طرق الدفع", to: "/payments" },
  shipping: { en: "Set the shipping prices", ar: "اضبط أسعار الشحن", to: "/shipping" },
  domain: { en: "Connect your own domain", ar: "اربط دومينك الخاص", to: "/store-settings/domains" },
  pixel: { en: "Connect your ad pixel", ar: "اربط بيكسل الإعلانات", to: SETUP_AT.pixels },
  order: { en: "Receive your first order", ar: "استقبل أول طلب", to: "/orders" },
};

const NEXT = {
  yesterday: { en: "And yesterday?", ar: "وأمس؟" },
  week: { en: "And this week?", ar: "وهذا الأسبوع؟" },
  month: { en: "And this month?", ar: "وهذا الشهر؟" },
  best: { en: "Which products sell best this month?", ar: "ما أكثر المنتجات مبيعًا هذا الشهر؟" },
  toConfirm: { en: "How many orders are waiting for confirmation?", ar: "كم طلبًا ينتظر التأكيد؟" },
  toShip: { en: "How many orders are ready to ship?", ar: "كم طلبًا جاهزًا للشحن؟" },
  salesToday: { en: "How are my sales today?", ar: "كيف مبيعاتي اليوم؟" },
  soldOut: { en: "Which products are sold out?", ar: "ما المنتجات التي نفدت؟" },
  lowSales: { en: "My sales are down, what should I check?", ar: "مبيعاتي قلّت، ماذا أراجع؟" },
  moreReceived: { en: "My delivery rate is low, what do I do?", ar: "نسبة التسليم عندي ضعيفة، ماذا أفعل؟" },
} satisfies Record<string, Text>;

/** The questions that follow one answered over a period: the other periods first. */
const otherPeriods = (range: AnalyticsRange) => (range === "today" ? [NEXT.yesterday, NEXT.week] : range === "7d" ? [NEXT.month] : [NEXT.week]);

/** "up 12% 📈" against the period before; "" when there is nothing to compare with. */
function change(value: number, previous: number | null, locale: Locale): string {
  if (!previous) return "";
  const percent = Math.round(((value - previous) / previous) * 100);
  if (percent === 0) return say(locale, { en: "About the same as the period before 〰️", ar: "مثل الفترة السابقة تقريبًا 〰️" });
  const by = formatPercentValue(Math.abs(percent) / 100, 0);
  if (percent > 0) return say(locale, { en: "Up {by} on the period before 📈", ar: "أعلى من الفترة السابقة بنسبة {by} 📈" }, { by });
  return say(locale, { en: "Down {by} on the period before 📉", ar: "أقل من الفترة السابقة بنسبة {by} 📉" }, { by });
}

/** The calls due now, the number the menu and the home page show; null for a role that may not read the queue. */
const callsDue = (workspaceId: string) =>
  apiClient.getConfirmationQueueCounts(workspaceId).then(
    (counts) => counts?.pendingDue ?? null,
    () => null
  );

/** The answer to a question about the store. It rejects as its read does, so the caller says it could not be read. */
export async function readFact(fact: Fact, store: FactReader, locale: Locale, openPage: string, signal?: AbortSignal): Promise<AssistantAnswer> {
  const ar = locale === "ar";
  const answer = (text: string, over: { to?: string; label?: string; next?: Text[]; links?: AssistantAnswer["links"] } = {}): AssistantAnswer => ({
    text,
    guide: null,
    links: over.links ?? (over.to ? [{ label: over.label ?? openPage, to: over.to }] : []),
    next: (over.next ?? []).map((text) => textIn(text, locale)),
    support: false,
  });
  if (!mayRead(fact.kind, store))
    return answer(say(locale, { en: "Your role in this store doesn't open these numbers 🔒 The store's owner can open them for you from «Members and invites» in Settings.", ar: "دورك في هذا المتجر لا يفتح هذه الأرقام 🔒 يستطيع صاحب المتجر أن يفتحها لك من «الأعضاء والدعوات» في الإعدادات." }));

  const when = textIn(PERIOD[fact.range], locale);
  const overview = () => insightsGetOverview(apiClient, store.id, { ...rangeWindows(fact.range).current, compare: "previous", funnelId: undefined });

  switch (fact.kind) {
    case "summary": {
      const seesSales = mayRead("sales", store);
      const [pipeline, due, today] = await Promise.all([apiClient.getOrderPipeline(store.id, {}, signal), callsDue(store.id), seesSales ? overview().catch(() => null) : null]);
      const lines = [
        ...(today
          ? [
              `- ${say(locale, { en: "Sales today", ar: "المبيعات اليوم" })}: **${formatMoney(today.metrics.sales.value, today.currency)}** 💰`,
              `- ${say(locale, { en: "Orders today", ar: "الطلبات اليوم" })}: **${formatCount(today.metrics.orders.value)}** 📦`,
              `- ${say(locale, { en: "Visits today", ar: "الزيارات اليوم" })}: **${formatCount(today.metrics.visits.value)}** 👀`,
            ]
          : []),
        `- ${say(locale, { en: "Waiting for confirmation", ar: "بانتظار التأكيد" })}: **${formatCount(due ?? pipeline.stages.pending_confirmation)}** 📞`,
        `- ${say(locale, { en: "Ready to ship", ar: "جاهزة للشحن" })}: **${formatCount(pipeline.stages.ready_to_ship)}** 🚚`,
      ];
      return answer(`${say(locale, { en: "Here is your store right now 👇", ar: "هذا وضع متجرك الآن 👇" })}\n${lines.join("\n")}`, { to: seesSales ? "/analytics" : "/orders", next: seesSales ? [NEXT.best, NEXT.week] : [] });
    }
    case "sales": {
      const { metrics, currency } = await overview();
      const { value, previous } = metrics.sales;
      const next = [...otherPeriods(fact.range), value !== null && previous !== null && value < previous ? NEXT.lowSales : NEXT.best];
      if (!value) return answer(say(locale, { en: "No sales {when} yet 🌱 Check that your ads are running and your store's link is out there.", ar: "لا توجد مبيعات {when} بعد 🌱 تأكد أن إعلاناتك تعمل وأن رابط متجرك منشور." }, { when }), { to: "/analytics", next });
      const orders = countOf("order", metrics.orders.value ?? 0);
      return answer([say(locale, { en: "You sold **{value}** {when}, from {orders} 💰", ar: "بعت بقيمة **{value}** {when} من {orders} 💰" }, { value: formatMoney(value, currency), when, orders }), change(value, previous, locale)].filter(Boolean).join("\n"), { to: "/analytics", next });
    }
    case "orders": {
      const { value, previous } = (await overview()).metrics.orders;
      const next = [...otherPeriods(fact.range), NEXT.toConfirm];
      if (!value) return answer(say(locale, { en: "No orders {when} yet 🌱", ar: "لم تصل طلبات {when} بعد 🌱" }, { when }), { to: "/orders", next });
      return answer([say(locale, { en: "You got **{value}** {when} 📦", ar: "وصلك **{value}** {when} 📦" }, { value: countOf("order", value), when }), change(value, previous, locale)].filter(Boolean).join("\n"), { to: "/orders", next });
    }
    case "visits": {
      const { visits, conversionRate } = (await overview()).metrics;
      const next = otherPeriods(fact.range);
      if (!visits.value) return answer(say(locale, { en: "No visits {when} yet 👀 Share your store's link or start an ad.", ar: "لا توجد زيارات {when} بعد 👀 شارك رابط متجرك أو شغّل إعلانًا." }, { when }), { to: "/analytics/web", next });
      const bought = conversionRate.value === null ? "" : say(locale, { en: "{value} of them ordered 🛒", ar: "اشترى منهم {value} 🛒" }, { value: formatPercentValue(conversionRate.value / 100) });
      return answer([`${say(locale, { en: "Visits to your store", ar: "زيارات متجرك" })} ${when}: **${formatCount(visits.value)}** 👀`, change(visits.value, visits.previous, locale), bought].filter(Boolean).join("\n"), { to: "/analytics/web", next });
    }
    case "best": {
      const { topProducts, currency } = await overview();
      const top = topProducts.filter((product) => product.name).slice(0, 5);
      const next = [NEXT.soldOut, NEXT.salesToday];
      if (top.length === 0) return answer(say(locale, { en: "No product was sold {when} yet 🌱", ar: "لم يُبع أي منتج {when} بعد 🌱" }, { when }), { to: "/analytics?tab=products", next });
      const list = top.map((product, i) => `${i + 1}. ${product.name}: ${countOf("piece", product.quantity)}، ${formatMoney(product.sales, currency)}`.replace("،", ar ? "،" : ","));
      return answer(`${say(locale, { en: "Your best sellers", ar: "الأكثر مبيعًا" })} ${when} 🏆\n${list.join("\n")}`, { to: "/analytics?tab=products", next });
    }
    case "profit": {
      const { metrics, currency } = await overview();
      const { value, previous } = metrics.netProfit;
      const next = [...otherPeriods(fact.range), NEXT.best];
      if (value === null) return answer(say(locale, { en: "I can't work out the profit {when} yet 🌱 It needs delivered orders and what your products cost you.", ar: "لا أستطيع حساب الربح {when} بعد 🌱 يحتاج إلى طلبات مُسلَّمة وتكلفة منتجاتك." }, { when }), { to: "/profit", next });
      const lead = say(locale, { en: "Your net profit {when}: **{value}** {value2}", ar: "صافي ربحك {when}: **{value}** {value2}" }, { when, value: formatMoney(value, currency), value2: value >= 0 ? "💵" : "⚠️" });
      return answer([lead, value > 0 && previous !== null && previous > 0 ? change(value, previous, locale) : "", say(locale, { en: "Counted from delivered orders, after the costs you entered.", ar: "يُحسب من الطلبات المُسلَّمة بعد التكاليف التي أدخلتها." })].filter(Boolean).join("\n"), { to: "/profit", next });
    }
    case "confirmationRate":
    case "deliveryRate": {
      const { value, previous } = (await overview()).metrics[fact.kind];
      const confirming = fact.kind === "confirmationRate";
      const name = confirming ? say(locale, { en: "Your confirmation rate", ar: "نسبة التأكيد" }) : say(locale, { en: "Your delivery rate", ar: "نسبة التسليم" });
      if (value === null) return answer(say(locale, { en: "There aren't enough orders {when} to count this yet 🌱", ar: "لا توجد طلبات كافية {when} لحساب {name} بعد 🌱" }, { when, name }), { to: "/analytics" });
      const before = previous === null ? "" : say(locale, { en: "It was {previous} in the period before {value}", ar: "كانت {previous} في الفترة السابقة {value}" }, { previous: formatPercentValue(previous / 100), value: value >= previous ? "📈" : "📉" });
      return answer([`${name} ${when}: **${formatPercentValue(value / 100)}** ${confirming ? "📞" : "🚚"}`, before].filter(Boolean).join("\n"), { to: "/analytics?tab=delivery", next: confirming ? [NEXT.toConfirm] : [NEXT.moreReceived] });
    }
    case "pipeline": {
      const { stages, total } = await apiClient.getOrderPipeline(store.id, {}, signal);
      const lines = (Object.keys(STAGE_NAME) as OrderStage[]).filter((stage) => stages[stage] > 0).map((stage) => `- ${textIn(STAGE_NAME[stage]!, locale)}: **${formatCount(stages[stage])}**`);
      return answer(`${say(locale, { en: "All your store's orders", ar: "كل طلبات متجرك" })}: **${formatCount(total)}** 📦${lines.length ? `\n${lines.join("\n")}` : ""}`, { to: "/orders", next: [NEXT.toConfirm, NEXT.toShip] });
    }
    case "stage": {
      const stage = fact.stage ?? "pending_confirmation";
      const [pipeline, due] = await Promise.all([apiClient.getOrderPipeline(store.id, {}, signal), stage === "pending_confirmation" ? callsDue(store.id) : null]);
      const all = pipeline.stages[stage] ?? 0;
      const n = due ?? all;
      const name = due === null ? textIn(STAGE_NAME[stage]!, locale) : say(locale, { en: "to confirm now", ar: "التي حان تأكيدها" });
      const to = stage === "pending_confirmation" ? "/confirmation-queue" : `/orders?stage=${stage}`;
      const next = stage === "pending_confirmation" ? [NEXT.toShip, NEXT.salesToday] : [NEXT.toConfirm, NEXT.salesToday];
      if (n === 0 && all === 0) return answer(say(locale, { en: "No orders are {name} right now ✅", ar: "لا توجد طلبات {name} الآن ✅" }, { name }), { to, next });
      const rest = all > n ? say(locale, { en: "All orders not confirmed yet: {all}.", ar: "وكل الطلبات التي لم تُؤكَّد بعد: {all}." }, { all: formatCount(all) }) : "";
      if (n === 0) return answer([say(locale, { en: "No calls are due right now ✅", ar: "لا مكالمات مستحقة الآن ✅" }), rest].join("\n"), { to, next });
      const tip = stage === "pending_confirmation" ? say(locale, { en: "The sooner you call, the more of them say yes 📞", ar: "كلما اتصلت أسرع زاد التأكيد 📞" }) : "";
      return answer([say(locale, { en: "**{orders}** {name} 📦", ar: "عدد الطلبات {name}: **{n}** 📦" }, { orders: countOf("order", n), name, n: formatCount(n) }), rest, tip].filter(Boolean).join("\n"), { to, next });
    }
    case "products": {
      const { active, draft, outOfStock } = await catalogProductSummary(apiClient, store.id);
      return answer(
        say(locale, { en: "Products on sale in your store: **{active}** 🛍️\n- Drafts: {draft}\n- Sold out: {outOfStock}", ar: "المنتجات المعروضة في متجرك: **{active}** 🛍️\n- مسودات: {draft}\n- نفد مخزونها: {outOfStock}" }, { active: formatCount(active), draft: formatCount(draft), outOfStock: formatCount(outOfStock) }),
        { to: "/catalog", next: outOfStock > 0 ? [NEXT.soldOut, NEXT.best] : [NEXT.best] }
      );
    }
    case "soldOut": {
      const { products } = await apiClient.listProducts(store.id, { status: "active", stock: "out", limit: 10 } as CatalogProductFilters);
      if (products.length === 0) return answer(say(locale, { en: "Everything you have on sale is in stock ✅", ar: "كل منتجاتك المعروضة متوفرة ✅ لا شيء نفد." }), { to: "/catalog", next: [NEXT.best] });
      return answer(`${say(locale, { en: "These are sold out ⚠️ Raise their stock to sell them again:", ar: "نفد مخزون هذه المنتجات ⚠️ ارفعه لتعود للبيع:" })}\n${products.map((product) => `- ${product.name}`).join("\n")}`, {
        links: products.slice(0, 2).map((product) => ({ label: product.name, to: `/catalog/${product.id}` })),
        next: [NEXT.best],
      });
    }
    case "setup": {
      const guide = await dashboardSetupGuide(apiClient, store.id);
      const missing = guide.steps.filter((step) => !step.done);
      const needed = missing.filter((step) => !step.optional);
      if (missing.length === 0) return answer(say(locale, { en: "Your store is complete, nothing is missing 🎉", ar: "متجرك مكتمل، لا ينقصه شيء 🎉" }), { next: [NEXT.salesToday, NEXT.best] });
      const line = (step: (typeof missing)[number]) => `- ${textIn(STEP_NAME[step.key], locale)}${step.optional ? say(locale, { en: " (optional)", ar: " (اختياري)" }) : ""}`;
      const lead = needed.length === 0 ? say(locale, { en: "Everything needed is done 🎉 Only optional steps are left:", ar: "الأساسيات كلها جاهزة 🎉 بقي ما هو اختياري:" }) : say(locale, { en: "Your store still needs 👇", ar: "ينقص متجرك 👇" });
      return answer(`${lead}\n${[...needed, ...missing.filter((step) => step.optional)].map(line).join("\n")}`, {
        links: [...needed, ...missing].filter((step, i, all) => all.indexOf(step) === i).slice(0, 2).map((step) => ({ label: textIn(STEP_NAME[step.key], locale), to: STEP_NAME[step.key].to })),
      });
    }
    case "order": {
      const { orders } = await dashboardSearch(apiClient, store.id, fact.order!, signal);
      const asked = fact.order!.toLowerCase();
      const exact = orders.filter((order) => order.orderNumber.toLowerCase().replace(/^#/, "") === asked);
      const found = exact.length > 0 ? exact : orders;
      if (found.length === 0) return answer(say(locale, { en: "I found no order with the number {order} 🔍 Check the number, or search by the customer's name or phone in «Orders».", ar: "لم أجد طلبًا برقم {order} 🔍 راجع الرقم، أو ابحث باسم العميل أو هاتفه في «الطلبات»." }, { order: fact.order! }), { to: "/orders" });
      if (found.length > 1) return answer(say(locale, { en: "I found more than one order like this 📦 Which one?", ar: "وجدت أكثر من طلب بهذا الرقم 📦 أيها تقصد؟" }), { links: found.map((order) => ({ label: order.orderNumber, to: `/orders/${order.id}` })) });
      const order = await apiClient.getOrder(store.id, found[0].id);
      const stage = order.stage ? textIn(STAGE_NAME[order.stage], locale) : undefined;
      return answer(
        [
          `${say(locale, { en: "Order", ar: "الطلب" })} **${order.orderNumber}** 📦`,
          ...(stage ? [`- ${say(locale, { en: "Status", ar: "الحالة" })}: ${stage}`] : []),
          `- ${say(locale, { en: "Total", ar: "الإجمالي" })}: ${formatMoney(order.totalAmount, order.currency)}`,
          ...(found[0].customerName ? [`- ${say(locale, { en: "Customer", ar: "العميل" })}: ${found[0].customerName}`] : []),
        ].join("\n"),
        { to: `/orders/${order.id}`, label: say(locale, { en: "Open the order", ar: "افتح الطلب" }) }
      );
    }
  }
}
