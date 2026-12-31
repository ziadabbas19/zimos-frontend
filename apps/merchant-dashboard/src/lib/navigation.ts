import { IconAnnounce, IconApps, IconAward, IconBag, IconBarChart3, IconBlog, IconCalculator, IconCard, IconCart, IconCash, IconCircleDollarSign, IconClick, IconClipboard, IconConfirm, IconCourier, IconCustomers, IconDiscounts, IconDownload, IconEmail, IconFindProduct, IconFootprints, IconFunnels, IconGift, IconGiftCards, IconGraduationCap, IconHistory, IconHome, IconLayout, IconLineChart, IconMedia, IconPackage, IconPage, IconPiggyBank, IconProtection, IconQuestions, IconRealtime, IconReturns, IconReviews, IconRobot, IconRuler, IconScale, IconServices, IconSettings, IconSparkle, IconStock, IconStore, IconSupport, IconSwap, IconTarget, IconTip, IconWallet, IconWarehouse, type IconComponent } from "@/components/icons";
import type { Permission, PlanFeatureKey } from "@store-builder/api-client";
import type { Messages } from "@/i18n/LocaleContext";
import type { TileTone } from "@/components/IconTile";
import { IconWhatsApp } from "@/components/brandIcons";
import { featureAppOf } from "@/lib/appPages";
import { hasAnyPermission } from "@/lib/permissions";
import {
  AI_ENABLED,
  APPS_ENABLED,
  BLOG_ENABLED,
  CUSTOMER_REFERRALS_ENABLED,
  EMAIL_CAMPAIGNS_ENABLED,
  GIFT_CARDS_ENABLED,
  LOYALTY_ENABLED,
  MERCHANT_REFERRALS_ENABLED,
  ORDER_PRODUCT_REPORTS_ENABLED,
  PAYMENT_DISPUTES_ENABLED,
  POS_ENABLED,
  PRODUCT_QUESTIONS_ENABLED,
  SIZE_CHARTS_ENABLED,
  STOCK_LOCATIONS_ENABLED,
  STORE_CREDIT_ENABLED,
  VIP_TIERS_ENABLED,
  VISITORS_ENABLED,
} from "@/lib/features";

/** Where "Loyalty & rewards" opens: the first of its four programmes that is switched on; null while none is. */
const REWARDS_HOME = LOYALTY_ENABLED
  ? "/loyalty"
  : VIP_TIERS_ENABLED
    ? "/loyalty/vip"
    : CUSTOMER_REFERRALS_ENABLED
      ? "/loyalty/referrals"
      : STORE_CREDIT_ENABLED
        ? "/store-credit"
        : null;

/**
 * What a permission list holds for the owner of the store and nobody else (the
 * backend's SYSTEM_ROLES): an entry that asks for it is the owner's own.
 */
const OWNER_ONLY = "*" as Permission;

/** The share "Refer & earn" gives, on its row: the backend's default (referrals/commissionPolicy). The page itself shows the code's own. */
const REFERRAL_SHARE_BP = 3000;

/** The four programmes of "Loyalty & rewards": each is a page of that one entry, whichever of them it opens on. */
export const REWARDS_PAGES: readonly string[] = ["/loyalty", "/loyalty/vip", "/loyalty/referrals", "/store-credit"];

export type NavKey =
  | "overview"
  | "orders"
  | "confirmationQueue"
  | "fraud"
  | "returns"
  | "disputes"
  | "pos"
  | "abandonedCarts"
  | "catalog"
  | "reviews"
  | "productQuestions"
  | "sizeCharts"
  | "stockLocations"
  | "stockTransfers"
  | "customers"
  | "discounts"
  | "orderRules"
  | "giftCards"
  | "blog"
  | "loyalty"
  | "offers"
  | "shipping"
  | "payments"
  | "website"
  | "storePages"
  | "funnels"
  | "analytics"
  | "ordersReport"
  | "productsReport"
  | "emailCampaigns"
  | "webAnalytics"
  | "visitors"
  | "attribution"
  | "realtime"
  | "subscription"
  | "settings"
  | "support"
  | "suggestions"
  | "settlements"
  | "inbox"
  | "automations"
  | "marketing"
  | "profit"
  | "ads"
  | "media"
  | "digital"
  | "ai"
  | "affiliates"
  | "subscriptions"
  | "services"
  | "referrals"
  | "shoppableImages"
  | "courses"
  | "storeSettings"
  | "collections"
  | "activity"
  | "apps";

/** Group headings. Separate from NavKey so a group and an item may share a name. */
export type NavGroupKey = "store" | "sales" | "growth";

/**
 * A count of waiting work shown on a row (lib/workCounts.ts): calls due now,
 * confirmed orders with no courier booked yet, unread messages.
 */
export type NavBadge = "toConfirm" | "toShip" | "unread" | "reviews";

export interface NavItem {
  /** Key into NAV_LABELS — the visible label is resolved per locale. */
  key: NavKey;
  to: string;
  icon: IconComponent;
  /** The icon's colour in the menu, by what the pages are about (IconTile has the list). Left out, the muted ink. */
  tone?: TileTone;
  /**
   * The permissions the page's own API asks for (its route's requirePermission,
   * or one of a requireAnyPermission list, in the backend): the entry shows
   * only to a role holding one of them (lib/permissions, on the permissions
   * the store list sent). Entries without it are shown to everyone.
   */
  requires?: readonly Permission[];
  /**
   * The entry this one sits under. Screens of one kind share one row of the
   * side menu and open from each other as tabs over the page
   * (components/shell/SectionTabs.tsx). For a member who cannot open the
   * parent, the row is the first of them they can (`sidebarRow`).
   */
  under?: string;
  /**
   * Not offered as a tab of its row, nor counted on it: opened from the
   * search, its key and the pages that link to it. Still the tab shown while
   * it is the page open, and the row of a member who can open nothing else of
   * the family.
   */
  offTabs?: true;
  /** A count of waiting work shown on the row (see NavBadge). */
  badge?: NavBadge;
  /**
   * A whole feature the store's plan holds (lib/usePlanFeatures): the entry
   * is left out while the plan lacks it and the server refuses it.
   */
  plan?: PlanFeatureKey;
  /** Drawn as a present: a wrapped box for its icon, and this share (basis points) on its tag. One row at most, or it is no longer a present. */
  gift?: number;
}

export interface NavGroup {
  /** Stable id, used to persist the collapsed state. */
  id: string;
  /** Key into NAV_GROUP_LABELS, or null for an unheaded group. */
  labelKey: NavGroupKey | null;
  items: NavItem[];
}

/**
 * Sidebar structure. Zimos is a store builder, so the menu is told from the
 * store outwards, in three headed groups that are always open:
 *
 *   - Home, then the store itself: its editor, funnels, products and offers.
 *   - What the store brings in: the orders and the customers.
 *   - Growing it: marketing and the numbers, profit among them.
 *   - Last: Apps, Settings and Support. Pages set up once and seldom opened again —
 *     the store's own settings, payments, shipping, the plan — are tabs of Settings.
 *   - Everything else is a tab of the row it belongs to (`under`), never a row:
 *     lost orders, returns and settlements open from
 *     Orders, messages from Customers, reviews from Products. The work waiting
 *     in a tab is counted on its row (`rowBadges`), so it is seen without
 *     opening anything.
 *   - What changes from member to member is their own pinned pages
 *     (SidebarShortcuts), drawn above all of this, and the switched-off
 *     features and pages their role cannot open, which are not drawn at all.
 *
 * Every entry here must map to a route in App.tsx — the sidebar is not a
 * roadmap. Features the backend does not serve yet stay out until they do.
 */
const GROUPS: NavGroup[] = [
  {
    id: "main",
    labelKey: null,
    items: [{ key: "overview", to: "/", icon: IconHome, tone: "blue" }],
  },
  {
    id: "store",
    labelKey: "store",
    items: [
      { key: "website", to: "/website", icon: IconLayout, tone: "cyan", requires: ["website.edit"] },
      // Every page of the store, the site's and the shop's, one press from the editor.
      { key: "storePages", to: "/website/pages", under: "/website", icon: IconPage, requires: ["website.edit"] },
      // How the store groups its products: part of how it looks, so beside its editor. Its address stays under /catalog.
      { key: "collections", to: "/catalog/collections", under: "/website", icon: IconStock, requires: ["products.manage"] },
      // The store blog only while the feature is switched on (lib/features).
      ...(BLOG_ENABLED ? [{ key: "blog" as const, to: "/blog", under: "/website", icon: IconBlog, requires: ["website.edit"] as Permission[] }] : []),
      { key: "funnels", to: "/funnels", icon: IconFunnels, tone: "green", requires: ["funnels.manage"] },
      { key: "catalog", to: "/catalog", icon: IconPackage, tone: "teal", requires: ["products.view"] },
      { key: "reviews", to: "/reviews", under: "/catalog", icon: IconReviews, badge: "reviews", requires: ["products.manage"], plan: "reviews" },
      // Shoppers' questions only while the feature is switched on (lib/features).
      ...(PRODUCT_QUESTIONS_ENABLED ? [{ key: "productQuestions" as const, to: "/questions", under: "/catalog", icon: IconQuestions, requires: ["products.view"] as Permission[] }] : []),
      // Size charts only while the feature is switched on (lib/features).
      ...(SIZE_CHARTS_ENABLED ? [{ key: "sizeCharts" as const, to: "/size-charts", under: "/catalog", icon: IconRuler, requires: ["products.view"] as Permission[] }] : []),
      // Stock locations and transfers only while the feature is switched on (lib/features).
      ...(STOCK_LOCATIONS_ENABLED
        ? [
            { key: "stockLocations" as const, to: "/stock-locations", under: "/catalog", icon: IconWarehouse, requires: ["inventory.view"] as Permission[] },
            { key: "stockTransfers" as const, to: "/stock-transfers", under: "/catalog", icon: IconSwap, requires: ["inventory.view"] as Permission[] },
          ]
        : []),
      { key: "digital", to: "/digital", under: "/catalog", icon: IconDownload, requires: ["products.view"] },
      { key: "courses", to: "/courses", under: "/catalog", icon: IconGraduationCap, requires: ["products.view"] },
      { key: "media", to: "/media", under: "/catalog", icon: IconMedia, requires: ["products.manage"] },
      { key: "shoppableImages", to: "/shoppable-images", under: "/catalog", icon: IconClick, requires: ["products.view"] },
      // With the app library on, every offer tool is an app: what is left here is the discount codes and the rules of an order.
      ...(APPS_ENABLED
        ? [
            { key: "discounts" as const, to: "/discounts", icon: IconDiscounts, tone: "pink" as const, requires: ["discounts.manage"] as Permission[] },
            { key: "orderRules" as const, to: "/offers/order-rules", under: "/discounts", icon: IconCart, requires: ["products.view"] as Permission[] },
          ]
        : [
            { key: "offers" as const, to: "/offers", icon: IconGift, tone: "pink" as const, requires: ["products.view"] as Permission[] },
            { key: "discounts" as const, to: "/discounts", under: "/offers", icon: IconDiscounts, requires: ["discounts.manage"] as Permission[] },
          ]),
      // Gift cards only while the feature is switched on (lib/features).
      ...(GIFT_CARDS_ENABLED ? [{ key: "giftCards" as const, to: "/gift-cards", under: "/offers", icon: IconGiftCards, requires: ["discounts.manage"] as Permission[] }] : []),
    ],
  },
  {
    id: "sales",
    labelKey: "sales",
    items: [
      { key: "orders", to: "/orders", icon: IconBag, tone: "orange", badge: "toShip", requires: ["orders.view"] },
      // Zimos builds the store; most merchants work their calls elsewhere, so the queue does not stand over the orders.
      { key: "confirmationQueue", to: "/confirmation-queue", under: "/orders", offTabs: true, icon: IconConfirm, badge: "toConfirm", requires: ["orders.confirm", "orders.manage"] },
      { key: "abandonedCarts", to: "/abandoned-carts", under: "/orders", icon: IconCart, requires: ["orders.view"] },
      { key: "returns", to: "/returns", under: "/orders", icon: IconReturns, requires: ["orders.view"] },
      // Chargebacks on online payments only while the feature is switched on (lib/features).
      ...(PAYMENT_DISPUTES_ENABLED ? [{ key: "disputes" as const, to: "/disputes", under: "/orders", icon: IconScale, requires: ["orders.view"] as Permission[] }] : []),
      // The till only while the feature is switched on (lib/features); ringing up a sale makes an order.
      ...(POS_ENABLED ? [{ key: "pos" as const, to: "/pos", under: "/orders", icon: IconCalculator, requires: ["orders.manage"] as Permission[] }] : []),
      { key: "fraud", to: "/fraud", under: "/orders", icon: IconProtection },
      { key: "settlements", to: "/settlements", under: "/orders", icon: IconCash, requires: ["financial_reports.view"] },
      { key: "customers", to: "/customers", icon: IconCustomers, tone: "cyan", requires: ["customers.view"] },
      { key: "inbox", to: "/inbox", under: "/customers", icon: IconWhatsApp, badge: "unread", requires: ["orders.confirm"] },
      // Points, levels, invites and store credit: one tab, only while one of them is switched on (lib/features).
      ...(REWARDS_HOME ? [{ key: "loyalty" as const, to: REWARDS_HOME, under: "/customers", icon: IconAward, requires: ["customers.view"] as Permission[] }] : []),
    ],
  },
  {
    id: "growth",
    labelKey: "growth",
    items: [
      { key: "marketing", to: "/marketing", icon: IconAnnounce, tone: "amber", requires: ["workspace.manage"] },
      // Email campaigns only while the feature is switched on (lib/features); hidden while the plan lacks them.
      ...(EMAIL_CAMPAIGNS_ENABLED
        ? [{ key: "emailCampaigns" as const, to: "/marketing/email-campaigns", under: "/marketing", icon: IconEmail, requires: ["discounts.manage"] as Permission[], plan: "email_campaigns" as const }]
        : []),
      { key: "automations", to: "/automations", under: "/marketing", icon: IconRobot, requires: ["automations.manage"] },
      // AI studio only while the AI features are switched on (lib/features).
      ...(AI_ENABLED ? [{ key: "ai" as const, to: "/ai", under: "/marketing", icon: IconSparkle, requires: ["products.manage", "website.edit", "funnels.manage", "orders.confirm"] as Permission[] }] : []),
      { key: "analytics", to: "/analytics", icon: IconBarChart3, tone: "violet", requires: ["analytics.view"] },
      // The orders and products reports only while switched on (lib/features).
      ...(ORDER_PRODUCT_REPORTS_ENABLED
        ? [
            { key: "ordersReport" as const, to: "/analytics/orders", under: "/analytics", icon: IconClipboard, requires: ["analytics.view"] as Permission[] },
            { key: "productsReport" as const, to: "/analytics/products", under: "/analytics", icon: IconFindProduct, requires: ["analytics.view"] as Permission[] },
          ]
        : []),
      { key: "realtime", to: "/analytics/realtime", under: "/analytics", icon: IconRealtime, requires: ["analytics.view"] },
      { key: "webAnalytics", to: "/analytics/web", under: "/analytics", icon: IconLineChart, requires: ["analytics.view"] },
      // The store's visitors, only while the feature is switched on (lib/features).
      ...(VISITORS_ENABLED
        ? [{ key: "visitors" as const, to: "/analytics/visitors", under: "/analytics", icon: IconFootprints, requires: ["analytics.view"] as Permission[] }]
        : []),
      { key: "attribution", to: "/analytics/attribution", under: "/analytics", icon: IconTarget, requires: ["analytics.view"] },
      { key: "profit", to: "/profit", under: "/analytics", icon: IconPiggyBank, requires: ["financial_reports.view"] },
      { key: "ads", to: "/ads", under: "/analytics", icon: IconCircleDollarSign, requires: ["financial_reports.view"] },
      // What the owner earns for bringing other merchants, only while the feature is switched on (lib/features).
      ...(MERCHANT_REFERRALS_ENABLED ? [{ key: "referrals" as const, to: "/referrals", icon: IconGift, tone: "pink" as const, requires: [OWNER_ONLY], gift: REFERRAL_SHARE_BP }] : []),
    ],
  },
  {
    id: "config",
    labelKey: null,
    items: [
      // The app library only while the feature is switched on (lib/features). What it connects is set up here first, so it stands over the settings.
      ...(APPS_ENABLED ? [{ key: "apps" as const, to: "/apps", icon: IconApps, tone: "violet" as const }] : []),
      { key: "settings", to: "/settings", icon: IconSettings },
      { key: "storeSettings", to: "/store-settings", under: "/settings", icon: IconStore, requires: ["website.edit"] },
      { key: "payments", to: "/payments", under: "/settings", icon: IconWallet, requires: ["workspace.manage"] },
      { key: "shipping", to: "/shipping", under: "/settings", icon: IconCourier, requires: ["shipping.manage", "tax.manage"] },
      { key: "subscription", to: "/subscription", under: "/settings", icon: IconCard, requires: ["billing.manage"] },
      { key: "activity", to: "/activity", under: "/settings", icon: IconHistory, requires: ["audit_log.view"] },
      { key: "support", to: "/support", icon: IconSupport, tone: "green", requires: ["workspace.manage"] },
      { key: "services", to: "/services", under: "/support", icon: IconServices },
      { key: "suggestions", to: "/suggestions", under: "/support", icon: IconTip },
    ],
  },
];

/**
 * The menu as it is read. While the app library is on, a page that is an app
 * there sits under Apps and not under the row it was a tab of: it is in one
 * place. It keeps its group, which is only where the Home shortcuts file it.
 */
export const NAV_GROUPS: NavGroup[] = GROUPS.map((group) => ({ ...group, items: group.items.map((item) => (featureAppOf(item.to) ? { ...item, under: "/apps" } : item)) }));

/** An entry and the ones that share its row: the parent first, then its tabs, in the order of NAV_GROUPS. */
export function navFamily(item: NavItem): NavItem[] {
  const home = item.under ?? item.to;
  // The parent first by hand: Apps stands below the groups its pages came from.
  return [...NAV_ITEMS.filter((entry) => entry.to === home), ...NAV_ITEMS.filter((entry) => entry.under === home)];
}

/** The row of the side menu an entry is reached from: the first of its family the member can open. */
export function sidebarRow(item: NavItem, canSee: (item: NavItem) => boolean): NavItem | undefined {
  return navFamily(item).find(canSee);
}

/** The counts drawn on a row: its own, and those of the tabs it holds, the most pressing first. */
export function rowBadges(row: NavItem, canSee: (item: NavItem) => boolean): NavBadge[] {
  const waiting = navFamily(row).filter((item) => canSee(item) && (item === row || !item.offTabs)).flatMap((item) => item.badge ?? []);
  return BADGE_ORDER.filter((badge) => waiting.includes(badge));
}

/** Calls first: an order nobody confirmed cannot ship. */
const BADGE_ORDER: readonly NavBadge[] = ["toConfirm", "toShip", "unread", "reviews"];

/** The group an item sits in — the first crumb of the page's breadcrumb. */
export function findNavGroup(item: NavItem): NavGroup | undefined {
  return NAV_GROUPS.find((group) => group.items.includes(item));
}

/**
 * Whether a member sees an entry: their role's permissions (Workspace.permissions)
 * hold one the page's API asks for (NavItem.requires). Unknown permissions
 * show it (lib/permissions).
 */
export function isNavItemVisible(item: NavItem, permissions: readonly string[] | null | undefined): boolean {
  return hasAnyPermission(permissions, item.requires);
}

/** Flat list, for anything that iterates items without caring about grouping. */
export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

/** The nav item a pathname belongs to (longest matching prefix), if any. */
export function findNavItem(pathname: string): NavItem | undefined {
  if (REWARDS_PAGES.includes(pathname)) return NAV_ITEMS.find((item) => item.key === "loyalty");
  // What a form of the site collected is read beside the customers it came from.
  if (pathname === "/form-submissions") return NAV_ITEMS.find((item) => item.key === "customers");
  let best: NavItem | undefined;
  for (const item of NAV_ITEMS) {
    const match =
      item.to === "/"
        ? pathname === "/"
        : pathname === item.to || pathname.startsWith(`${item.to}/`);
    if (match && (!best || item.to.length > best.to.length)) best = item;
  }
  // An app with no entry of its own (the offer tools): the library it is opened from.
  if (featureAppOf(pathname) && best?.under !== "/apps") return NAV_ITEMS.find((item) => item.key === "apps");
  return best;
}

/** Sidebar / drawer labels. Read with `useT(NAV_LABELS)`. */
export const NAV_LABELS = {
  en: {
    overview: "Home",
    orders: "Orders",
    confirmationQueue: "Confirmation queue",
    fraud: "Fraud protection",
    returns: "Returns",
    disputes: "Disputes",
    pos: "Point of sale",
    abandonedCarts: "Lost orders",
    catalog: "Products",
    reviews: "Reviews",
    productQuestions: "Questions",
    sizeCharts: "Size charts",
    stockLocations: "Locations",
    stockTransfers: "Transfers",
    customers: "Customers",
    discounts: "Discounts",
    orderRules: "Minimum order",
    giftCards: "Gift cards",
    blog: "Blog",
    loyalty: "Loyalty & rewards",
    offers: "Offers",
    shipping: "Shipping & Tax",
    payments: "Payments",
    website: "Store editor",
    storePages: "Pages",
    funnels: "Funnels",
    analytics: "Analytics",
    ordersReport: "Orders report",
    productsReport: "Products report",
    emailCampaigns: "Email campaigns",
    webAnalytics: "Web analytics",
    visitors: "Visitors",
    realtime: "Realtime",
    subscription: "My Plan",
    attribution: "Sales sources",
    activity: "Activity log",
    settings: "Settings",
    support: "Contact support",
    suggestions: "Suggest a feature",
    settlements: "COD settlements",
    inbox: "Messages",
    automations: "Automations",
    marketing: "Marketing",
    profit: "Profit",
    ads: "Ad spend",
    media: "Media library",
    digital: "Digital products",
    ai: "AI studio",
    affiliates: "Affiliates",
    subscriptions: "Subscriptions",
    services: "Services",
    referrals: "Refer & earn",
    shoppableImages: "Shoppable images",
    courses: "Courses",
    storeSettings: "Site settings",
    collections: "Collections",
    apps: "Apps",
  },
  ar: {
    overview: "الرئيسية",
    orders: "الطلبات",
    confirmationQueue: "قائمة التأكيد",
    fraud: "الحماية من الاحتيال",
    returns: "المرتجعات",
    disputes: "النزاعات",
    pos: "نقطة البيع",
    abandonedCarts: "الطلبات المفقودة",
    catalog: "المنتجات",
    reviews: "التقييمات",
    productQuestions: "الأسئلة",
    sizeCharts: "جداول المقاسات",
    stockLocations: "أماكن التخزين",
    stockTransfers: "نقل المخزون",
    customers: "العملاء",
    discounts: "الخصومات",
    orderRules: "الحد الأدنى للطلب",
    giftCards: "بطاقات الهدايا",
    blog: "المدونة",
    loyalty: "الولاء والمكافآت",
    offers: "العروض",
    shipping: "الشحن والضرائب",
    payments: "المدفوعات",
    website: "محرر المتجر",
    storePages: "الصفحات",
    funnels: "مسارات البيع",
    analytics: "التحليلات",
    ordersReport: "تقرير الطلبات",
    productsReport: "تقرير المنتجات",
    emailCampaigns: "حملات البريد",
    webAnalytics: "زيارات الموقع",
    visitors: "الزوار",
    attribution: "مصادر المبيعات",
    realtime: "مباشر الآن",
    subscription: "خطتي",
    activity: "سجل النشاط",
    settings: "الإعدادات",
    support: "تواصل مع الدعم",
    suggestions: "اقترح ميزة",
    settlements: "تحصيل الشحن",
    inbox: "الرسائل",
    automations: "الأتمتة",
    marketing: "التسويق",
    profit: "الأرباح",
    ads: "مصاريف الإعلانات",
    media: "مكتبة الصور",
    digital: "المنتجات الرقمية",
    ai: "استوديو الذكاء الاصطناعي",
    affiliates: "المسوّقون بالعمولة",
    subscriptions: "الاشتراكات",
    services: "الخدمات",
    referrals: "اكسب من الإحالة",
    shoppableImages: "الصور التفاعلية",
    courses: "الكورسات",
    storeSettings: "إعدادات الموقع",
    collections: "المجموعات",
    apps: "التطبيقات",
  },
} satisfies Messages<NavKey>;

/** Group headings. Read with `useT(NAV_GROUP_LABELS)`. */
export const NAV_GROUP_LABELS = {
  en: { store: "Your store", sales: "Sales", growth: "Growth" },
  ar: { store: "متجرك", sales: "المبيعات", growth: "النمو" },
} satisfies Messages<NavGroupKey>;
