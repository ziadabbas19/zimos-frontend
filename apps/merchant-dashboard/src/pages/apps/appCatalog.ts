import type { AppConnections, Permission, PlanFeatureKey, TrackingPixelPlatform } from "@store-builder/api-client";
import {
  IconAnnounce,
  IconAward,
  IconBag,
  IconBellRinging,
  IconBlog,
  IconCalculator,
  IconCircleDollarSign,
  IconClick,
  IconCode,
  IconCoins,
  IconCourier,
  IconDoor,
  IconDownload,
  IconEmail,
  IconFootprints,
  IconGift,
  IconGiftCards,
  IconGraduationCap,
  IconLayers,
  IconLink,
  IconPackage,
  IconPackagePlus,
  IconPiggyBank,
  IconPlug,
  IconQuestions,
  IconReturns,
  IconReviews,
  IconRobot,
  IconRss,
  IconRuler,
  IconScale,
  IconSparkle,
  IconSquarePlus,
  IconStore,
  IconTable,
  IconTarget,
  IconTrendUp,
  IconTrophy,
  IconUserAdd,
  IconPeople,
  IconWallet,
  IconWarehouse,
  type IconComponent,
} from "@/components/icons";
import {
  AD_PIXELS_ENABLED,
  AI_ENABLED,
  BLOG_ENABLED,
  CART_REWARDS_ENABLED,
  EMAIL_CAMPAIGNS_ENABLED,
  GIFT_CARDS_ENABLED,
  MCP_ENABLED,
  PAYMENT_DISPUTES_ENABLED,
  POS_ENABLED,
  PRODUCT_COMBOS_ENABLED,
  PRODUCT_QUESTIONS_ENABLED,
  SIZE_CHARTS_ENABLED,
  STOCK_LOCATIONS_ENABLED,
  VISITORS_ENABLED,
} from "@/lib/features";
import { FEATURE_APP_PAGES, type FeatureAppId } from "@/lib/appPages";
import { REWARDS_HOME } from "@/pages/loyalty/RewardsTabs";
import { PLATFORM_META, isExtraPlatform } from "@/pages/marketing/pixelPlatforms";

/**
 * What the app library offers. Two kinds:
 *
 *   connection  a service outside Zimos. It is installed when the store is
 *               connected to it, and its page here IS the connection's own
 *               form (AppSetup), the same one the settings show.
 *   feature     a part of Zimos itself. Installed for everyone until a store
 *               removes it (lib/installedApps); its own page does the work.
 *
 * Couriers and gateways are not listed here: which ones there are is the
 * server's to say (AppConnections.couriers / gateways), store by store.
 */
interface Bilingual {
  en: string;
  ar: string;
}

export type AppCategory = "shipping" | "payments" | "pixels" | "messages" | "sheets" | "ai" | "connect" | "sell" | "store" | "operations";

/** The sections of the library, in the order they are read. */
export const APP_CATEGORIES: { id: AppCategory; icon: IconComponent; title: Bilingual }[] = [
  { id: "shipping", icon: IconCourier, title: { en: "Shipping companies", ar: "شركات الشحن" } },
  { id: "payments", icon: IconWallet, title: { en: "Payments", ar: "الدفع" } },
  { id: "pixels", icon: IconTarget, title: { en: "Pixels & tracking", ar: "البيكسلات والتتبع" } },
  { id: "sheets", icon: IconTable, title: { en: "Sheets", ar: "الجداول" } },
  { id: "messages", icon: IconAnnounce, title: { en: "Messages & marketing", ar: "الرسائل والتسويق" } },
  { id: "ai", icon: IconSparkle, title: { en: "Artificial intelligence", ar: "الذكاء الاصطناعي" } },
  { id: "connect", icon: IconPlug, title: { en: "Connect any app", ar: "ربط أي تطبيق" } },
  { id: "sell", icon: IconGift, title: { en: "Offers & loyalty", ar: "العروض والولاء" } },
  { id: "store", icon: IconStore, title: { en: "Store & products", ar: "المتجر والمنتجات" } },
  { id: "operations", icon: IconBag, title: { en: "Orders & numbers", ar: "الطلبات والأرقام" } },
];

/** What an app is drawn with: a courier's or gateway's logo file, a way to pay by hand, a brand's mark, a pixel platform's, or one of our icons. */
export type AppMark = { provider: string } | { payment: "instapay" | "wallet" } | { brand: string } | { platform: TrackingPixelPlatform } | { icon: IconComponent };

interface AppBase {
  /** In its address (/apps/<id>): kept once published. */
  id: string;
  category: AppCategory;
  name: Bilingual;
  /** What it does for the store, in one line. */
  hint: Bilingual;
  words?: string[];
  mark: AppMark;
  /** The permissions its own screen asks for, one of which the member must hold. */
  requires: readonly Permission[];
  plan?: PlanFeatureKey;
}

export interface ConnectionApp extends AppBase {
  kind: "connection";
  /** Its key in AppConnections.connections; none for one that is always on. */
  connection?: string;
}

export interface FeatureApp extends AppBase {
  kind: "feature";
  id: FeatureAppId;
  /** Where the work is done. */
  to: string;
  /** What removing it does to the store itself: switches it off, leaves what the merchant started running, or touches nothing shoppers see. */
  onRemove: "stops" | "keepsRunning" | "menuOnly";
}

export type StoreApp = ConnectionApp | FeatureApp;

const same = (name: string): Bilingual => ({ en: name, ar: name });

const COURIER_HINT: Bilingual = { en: "Book deliveries, print labels and follow every parcel from the order.", ar: "احجز الشحنات واطبع البوالص وتابع كل شحنة من صفحة الطلب." };
const GATEWAY_HINT: Bilingual = { en: "Take cards and mobile wallets, paid straight into your own account.", ar: "استقبل البطاقات والمحافظ، ويصل المال إلى حسابك مباشرة." };
const PIXEL_HINT: Bilingual = { en: "Send visits, carts and orders to your ads, from the page and from the server.", ar: "أرسل الزيارات والسلات والطلبات إلى إعلاناتك، من الصفحة ومن الخادم." };

/** What a platform is for, where it is not an ads pixel. */
const PLATFORM_HINTS: Partial<Record<TrackingPixelPlatform, Bilingual>> = {
  google: { en: "Google Analytics and Google Ads conversions.", ar: "إحصائيات Google Analytics وتحويلات Google Ads." },
  gtm: { en: "Add any tag from Google Tag Manager without touching the store.", ar: "أضف أي وسم من Google Tag Manager دون تعديل المتجر." },
  clarity: { en: "Recordings and heat maps of what visitors do.", ar: "تسجيلات وخرائط حرارية لما يفعله الزوار." },
};

const PIXELS: ConnectionApp[] = (Object.keys(PLATFORM_META) as TrackingPixelPlatform[])
  .filter((platform) => AD_PIXELS_ENABLED || !isExtraPlatform(platform))
  .map((platform) => ({
    kind: "connection",
    id: `pixel-${platform}`,
    category: "pixels",
    name: same(PLATFORM_META[platform].name),
    hint: PLATFORM_HINTS[platform] ?? PIXEL_HINT,
    words: ["pixel", "بيكسل", "conversions api", "capi", platform],
    mark: { platform },
    requires: ["workspace.manage"],
    connection: `pixel:${platform}`,
  }));

const CONNECTIONS: ConnectionApp[] = [
  {
    kind: "connection",
    id: "other-courier",
    category: "shipping",
    name: { en: "Any other shipping company", ar: "أي شركة شحن أخرى" },
    hint: { en: "Aramex, R2S or any company: type its tracking number on the order.", ar: "أرامكس أو R2S أو أي شركة: اكتب رقم البوليصة على الطلب." },
    words: ["aramex", "r2s", "voo", "turbo", "shipblu", "egypt post", "البريد المصري", "manual", "يدوي", "شحن"],
    mark: { icon: IconCourier },
    requires: ["shipping.manage"],
  },
  {
    kind: "connection",
    id: "own-couriers",
    category: "shipping",
    name: { en: "Your own couriers", ar: "مندوبوك" },
    hint: { en: "Your delivery people, with a sheet and a cash settlement for each.", ar: "مندوبو التوصيل لديك، ولكل واحد كشف توصيل وتسوية تحصيل." },
    words: ["delivery", "مندوب", "توصيل"],
    mark: { icon: IconPeople },
    requires: ["shipping.manage"],
  },
  {
    kind: "connection",
    id: "instapay",
    category: "payments",
    name: same("InstaPay"),
    hint: { en: "Shoppers transfer to your InstaPay address and send the receipt with the order.", ar: "يحوّل العميل إلى عنوان InstaPay الخاص بك ويرفق الإيصال مع الطلب." },
    words: ["انستاباي", "إنستاباي", "تحويل", "transfer"],
    mark: { payment: "instapay" },
    requires: ["workspace.manage"],
    connection: "manual:instapay",
  },
  {
    kind: "connection",
    id: "wallets",
    category: "payments",
    name: { en: "Mobile wallets", ar: "محافظ الموبايل" },
    hint: { en: "Vodafone Cash and any other wallet number, with the receipt on the order.", ar: "فودافون كاش وأي رقم محفظة آخر، والإيصال مع الطلب." },
    words: ["vodafone cash", "فودافون كاش", "orange cash", "etisalat cash", "محفظة"],
    mark: { payment: "wallet" },
    requires: ["workspace.manage"],
    connection: "manual:wallet",
  },
  ...PIXELS,
  {
    kind: "connection",
    id: "google-sheets",
    category: "sheets",
    name: { en: "Google Sheets", ar: "جداول Google" },
    hint: { en: "Every order in your own sheet: one row each, updated as its status changes.", ar: "كل طلب في جدولك: صف لكل طلب، يتحدّث مع تغيّر حالته." },
    words: ["excel", "spreadsheet", "شيت", "جوجل شيت", "إكسل", "جدول بيانات"],
    mark: { brand: "Google Sheets" },
    requires: ["webhooks.manage"],
    connection: "webhook:google-sheets",
  },
  {
    kind: "connection",
    id: "whatsapp",
    category: "messages",
    name: { en: "WhatsApp Business", ar: "واتساب للأعمال" },
    hint: { en: "Read and answer customers, and send order messages from your own number.", ar: "اقرأ رسائل العملاء ورد عليها، وأرسل رسائل الطلبات من رقمك." },
    words: ["whatsapp cloud", "واتس", "رسائل"],
    mark: { brand: "whatsapp" },
    requires: ["workspace.manage"],
    connection: "whatsapp:cloud",
  },
  {
    kind: "connection",
    id: "order-emails",
    category: "messages",
    name: { en: "Order emails", ar: "رسائل بريد الطلبات" },
    hint: { en: "The emails a shopper gets: order placed, shipped, delivered.", ar: "الرسائل التي تصل العميل: استلام الطلب والشحن والتوصيل." },
    words: ["email", "إيميل", "بريد"],
    mark: { icon: IconEmail },
    requires: ["workspace.manage"],
  },
  ...(MCP_ENABLED
    ? ([
        {
          kind: "connection",
          id: "claude",
          category: "ai",
          name: same("Claude"),
          hint: { en: "Ask Claude to add products, edit your pages or read your numbers.", ar: "اطلب من Claude إضافة منتجات أو تعديل صفحاتك أو قراءة أرقامك." },
          words: ["mcp", "assistant", "مساعد", "كلود"],
          mark: { brand: "claude" },
          requires: ["api_keys.manage"],
          connection: "assistant:claude",
        },
        {
          kind: "connection",
          id: "chatgpt",
          category: "ai",
          name: same("ChatGPT"),
          hint: { en: "The same from ChatGPT: your store in the conversation.", ar: "الشيء نفسه من ChatGPT: متجرك داخل المحادثة." },
          words: ["openai", "mcp", "assistant", "مساعد", "شات جي بي تي"],
          mark: { brand: "chatgpt" },
          requires: ["api_keys.manage"],
          connection: "assistant:chatgpt",
        },
      ] satisfies ConnectionApp[])
    : []),
  {
    kind: "connection",
    id: "zapier",
    category: "connect",
    name: same("Zapier"),
    hint: { en: "Send orders and customers to thousands of apps without code.", ar: "أرسل الطلبات والعملاء إلى آلاف التطبيقات دون كود." },
    words: ["automation", "أتمتة", "زابير"],
    mark: { brand: "zapier" },
    requires: ["webhooks.manage"],
    connection: "webhook:zapier",
  },
  {
    kind: "connection",
    id: "make",
    category: "connect",
    name: same("Make"),
    hint: { en: "Build a scenario that starts with every order.", ar: "ابنِ سيناريو يبدأ مع كل طلب." },
    words: ["integromat", "automation", "أتمتة"],
    mark: { brand: "make" },
    requires: ["webhooks.manage"],
    connection: "webhook:make",
  },
  {
    kind: "connection",
    id: "n8n",
    category: "connect",
    name: same("n8n"),
    hint: { en: "Your own workflows, on your server or theirs.", ar: "مسارات عمل خاصة بك، على خادمك أو خادمهم." },
    words: ["automation", "workflow", "أتمتة"],
    mark: { brand: "n8n" },
    requires: ["webhooks.manage"],
    connection: "webhook:n8n",
  },
  {
    kind: "connection",
    id: "webhooks",
    category: "connect",
    name: { en: "Any other app", ar: "أي تطبيق آخر" },
    hint: { en: "An ERP, an accounting system, a call centre: anything that can receive a web address.", ar: "نظام محاسبة أو مخزون أو كول سنتر: أي نظام يستقبل البيانات على رابط." },
    words: ["webhook", "erp", "odoo", "crm", "محاسبة", "ويب هوك"],
    mark: { icon: IconPlug },
    requires: ["webhooks.manage"],
    connection: "webhook:custom",
  },
  {
    kind: "connection",
    id: "api",
    category: "connect",
    name: { en: "API keys", ar: "مفاتيح API" },
    hint: { en: "For a developer: read and write orders, products and customers.", ar: "للمطوّر: قراءة وكتابة الطلبات والمنتجات والعملاء." },
    words: ["developer", "rest", "مطور"],
    mark: { icon: IconCode },
    requires: ["api_keys.manage"],
    connection: "api:key",
  },
];

/** `to` is the feature's first page unless it says otherwise. */
const feature = (id: FeatureAppId, category: AppCategory, icon: IconComponent, onRemove: FeatureApp["onRemove"], requires: readonly Permission[], name: Bilingual, hint: Bilingual, more: Partial<FeatureApp> = {}): FeatureApp => ({
  kind: "feature",
  id,
  category,
  name,
  hint,
  mark: { icon },
  requires,
  to: FEATURE_APP_PAGES[id][0],
  onRemove,
  ...more,
});

const only = (on: boolean, app: () => FeatureApp): FeatureApp[] => (on ? [app()] : []);

const FEATURES: FeatureApp[] = [
  // Messages & marketing
  feature("automations", "messages", IconRobot, "keepsRunning", ["automations.manage"], { en: "Automations", ar: "الأتمتة" }, { en: "Messages and steps that run by themselves when something happens.", ar: "رسائل وخطوات تعمل وحدها عند حدوث شيء." }),
  ...only(EMAIL_CAMPAIGNS_ENABLED, () => feature("email-campaigns", "messages", IconEmail, "menuOnly", ["discounts.manage"], { en: "Email campaigns", ar: "حملات البريد" }, { en: "Design an email and send it to the customers you choose.", ar: "صمّم رسالة وأرسلها إلى العملاء الذين تختارهم." }, { plan: "email_campaigns" })),
  feature("newsletter", "messages", IconUserAdd, "keepsRunning", ["products.view"], { en: "Newsletter sign-up", ar: "الاشتراك في النشرة" }, { en: "Collect mobile numbers from visitors who want to hear from you.", ar: "اجمع أرقام الزوار الذين يريدون متابعتك." }),
  feature("product-feed", "pixels", IconRss, "keepsRunning", ["products.view"], { en: "Product feed", ar: "ملف المنتجات" }, { en: "A catalog link for Meta, Google, TikTok and Snapchat.", ar: "رابط كتالوج لـ Meta وGoogle وTikTok وSnapchat." }, { words: ["catalog", "كتالوج"] }),
  feature("ad-spend", "pixels", IconCircleDollarSign, "menuOnly", ["financial_reports.view"], { en: "Ad spend", ar: "مصاريف الإعلانات" }, { en: "What each campaign cost beside what it sold.", ar: "تكلفة كل حملة بجانب ما باعته." }),
  // Artificial intelligence
  ...only(AI_ENABLED, () => feature("ai-studio", "ai", IconSparkle, "menuOnly", ["products.manage", "website.edit", "funnels.manage", "orders.confirm"], { en: "AI studio", ar: "استوديو الذكاء الاصطناعي" }, { en: "Write product texts and make pictures for your store.", ar: "اكتب نصوص المنتجات وأنشئ صورًا لمتجرك." })),
  // Offers & loyalty
  feature("bundles", "sell", IconLayers, "keepsRunning", ["products.view"], { en: "Bundles", ar: "الباقات" }, { en: "Buy more, pay less per piece.", ar: "اشترِ أكثر وادفع أقل للقطعة." }),
  ...only(PRODUCT_COMBOS_ENABLED, () => feature("combos", "sell", IconPackage, "keepsRunning", ["products.view"], { en: "Combos", ar: "باقات المنتجات" }, { en: "Different products sold together at one price.", ar: "منتجات مختلفة تُباع معًا بسعر واحد." }, { plan: "combos" })),
  ...only(CART_REWARDS_ENABLED, () => feature("cart-rewards", "sell", IconTrophy, "stops", ["products.view"], { en: "Cart rewards", ar: "مكافآت السلة" }, { en: "A progress bar in the cart that unlocks a discount or free shipping.", ar: "شريط تقدّم في السلة يفتح خصمًا أو شحنًا مجانيًا." }, { plan: "cart_rewards" })),
  feature("order-bumps", "sell", IconSquarePlus, "keepsRunning", ["products.view"], { en: "Order bumps", ar: "إضافات الطلب" }, { en: "A tick box on the order form: add this to your order.", ar: "مربع اختيار في نموذج الطلب: أضف هذا إلى طلبك." }),
  feature("upsells", "sell", IconTrendUp, "keepsRunning", ["products.view"], { en: "Post-purchase upsell", ar: "عرض بعد الشراء" }, { en: "One more offer on the thank-you page, added with one tap.", ar: "عرض إضافي في صفحة الشكر، يُضاف بضغطة واحدة." }),
  feature("cross-sell", "sell", IconPackagePlus, "keepsRunning", ["products.view"], { en: "Cross-sell", ar: "منتجات مقترحة" }, { en: "Suggest products that go with what is in the cart.", ar: "اقترح منتجات تناسب ما في السلة." }),
  feature("exit-popup", "sell", IconDoor, "keepsRunning", ["products.view"], { en: "Exit popup", ar: "نافذة الخروج" }, { en: "A last offer with a coupon for a visitor who is leaving.", ar: "عرض أخير بكوبون لزائر يغادر." }),
  feature("social-proof", "sell", IconBellRinging, "keepsRunning", ["products.view"], { en: "Sales notifications", ar: "إشعارات المبيعات" }, { en: "“Ahmed from Mansoura bought this”, from real orders only.", ar: "«أحمد من المنصورة اشترى هذا»، من طلبات حقيقية فقط." }),
  feature("referral-links", "sell", IconLink, "keepsRunning", ["products.view"], { en: "Referral links", ar: "روابط الإحالة" }, { en: "A link per marketer, and the orders each one brought.", ar: "رابط لكل مسوّق، والطلبات التي جاءت منه." }),
  ...only(GIFT_CARDS_ENABLED, () => feature("gift-cards", "sell", IconGiftCards, "keepsRunning", ["discounts.manage"], { en: "Gift cards", ar: "بطاقات الهدايا" }, { en: "Cards with a balance, spent like money in your store.", ar: "بطاقات برصيد يُدفع به في متجرك." })),
  ...(REWARDS_HOME
    ? [feature("loyalty", "sell", IconAward, "stops", ["customers.view"], { en: "Loyalty & rewards", ar: "الولاء والمكافآت" }, { en: "Points, levels, invites and store credit.", ar: "نقاط ومستويات ودعوات ورصيد في المتجر." }, { to: REWARDS_HOME, words: ["points", "vip", "نقاط"] })]
    : []),
  // Store & products
  feature("reviews", "store", IconReviews, "keepsRunning", ["products.manage"], { en: "Reviews", ar: "التقييمات" }, { en: "Ask buyers for a review and choose what shows on the product.", ar: "اطلب تقييم المشترين واختر ما يظهر على المنتج." }, { plan: "reviews" }),
  ...only(PRODUCT_QUESTIONS_ENABLED, () => feature("questions", "store", IconQuestions, "keepsRunning", ["products.view"], { en: "Product questions", ar: "أسئلة المنتجات" }, { en: "Shoppers ask on the product page, you answer for everyone.", ar: "يسأل العميل في صفحة المنتج، وتظهر إجابتك للجميع." })),
  ...only(SIZE_CHARTS_ENABLED, () => feature("size-charts", "store", IconRuler, "keepsRunning", ["products.view"], { en: "Size charts", ar: "جداول المقاسات" }, { en: "One chart for many products, opened beside the sizes.", ar: "جدول واحد لمنتجات كثيرة، يُفتح بجانب المقاسات." })),
  ...only(BLOG_ENABLED, () => feature("blog", "store", IconBlog, "keepsRunning", ["website.edit"], { en: "Blog", ar: "المدونة" }, { en: "Articles that bring visitors from search.", ar: "مقالات تجلب زوارًا من البحث." })),
  feature("shoppable-images", "store", IconClick, "keepsRunning", ["products.view"], { en: "Shoppable images", ar: "الصور التفاعلية" }, { en: "Tag products on a picture and sell from it.", ar: "ضع المنتجات على الصورة وبِع منها." }),
  feature("digital", "store", IconDownload, "keepsRunning", ["products.view"], { en: "Digital products", ar: "المنتجات الرقمية" }, { en: "Sell files, delivered as soon as they are paid for.", ar: "بِع ملفات تصل فور الدفع." }),
  feature("courses", "store", IconGraduationCap, "keepsRunning", ["products.view"], { en: "Courses", ar: "الكورسات" }, { en: "Lessons a customer opens after buying.", ar: "دروس يفتحها العميل بعد الشراء." }),
  ...only(STOCK_LOCATIONS_ENABLED, () => feature("stock-locations", "store", IconWarehouse, "keepsRunning", ["inventory.view"], { en: "Stock locations", ar: "أماكن التخزين" }, { en: "Several branches or warehouses, and transfers between them.", ar: "أكثر من فرع أو مخزن، ونقل المخزون بينها." })),
  ...only(POS_ENABLED, () => feature("pos", "store", IconCalculator, "menuOnly", ["orders.manage"], { en: "Point of sale", ar: "نقطة البيع" }, { en: "Sell in your shop from the same stock.", ar: "بِع في محلك من المخزون نفسه." }, { words: ["cashier", "كاشير"] })),
  // Orders & numbers
  feature("returns", "operations", IconReturns, "stops", ["orders.view"], { en: "Returns", ar: "المرتجعات" }, { en: "Returns and exchanges, from the request to the refund.", ar: "الاسترجاع والاستبدال، من الطلب حتى رد المال." }),
  ...only(PAYMENT_DISPUTES_ENABLED, () => feature("disputes", "operations", IconScale, "menuOnly", ["orders.view"], { en: "Disputes", ar: "النزاعات" }, { en: "Chargebacks on online payments, and their deadlines.", ar: "اعتراضات الدفع الإلكتروني ومواعيدها." })),
  feature("settlements", "operations", IconCoins, "menuOnly", ["financial_reports.view"], { en: "COD settlements", ar: "تحصيل الشحن" }, { en: "What the courier collected and what it still owes you.", ar: "ما حصّلته شركة الشحن وما بقي لك عندها." }),
  feature("profit", "operations", IconPiggyBank, "menuOnly", ["financial_reports.view"], { en: "Profit", ar: "الأرباح" }, { en: "What is left after costs, shipping and ads.", ar: "ما يتبقى بعد التكاليف والشحن والإعلانات." }),
  ...only(VISITORS_ENABLED, () => feature("visitors", "operations", IconFootprints, "menuOnly", ["analytics.view"], { en: "Visitors", ar: "الزوار" }, { en: "Each visit: where it came from and what it opened.", ar: "كل زيارة: من أين جاءت وماذا فتحت." })),
];

/** The library for this store: the server's couriers and gateways, then everything above. */
export function appsOf(connections: AppConnections | undefined): StoreApp[] {
  const provider = (kind: "courier" | "gateway", category: AppCategory, hint: Bilingual, requires: Permission[]) =>
    ({ code, name }: { code: string; name: string }): ConnectionApp => ({
      kind: "connection",
      id: `${kind}-${code}`,
      category,
      name: same(name),
      hint,
      mark: { provider: code },
      requires,
      connection: `${kind}:${code}`,
    });
  return [
    ...(connections?.couriers ?? []).map(provider("courier", "shipping", COURIER_HINT, ["shipping.manage"])),
    ...(connections?.gateways ?? []).map(provider("gateway", "payments", GATEWAY_HINT, ["workspace.manage"])),
    ...CONNECTIONS,
    ...FEATURES,
  ];
}
