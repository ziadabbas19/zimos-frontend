import type { LucideIcon } from "lucide-react";
import {
  Banknote,
  Download,
  Footprints,
  GraduationCap,
  MousePointerClick,
  Handshake,
  Sparkles,
  Activity,
  CircleDollarSign,
  BarChart3,
  ClipboardList,
  Mail,
  PackageSearch,
  Bot,
  PhoneCall,
  CreditCard,
  Gift,
  Globe,
  History,
  Images,
  House,
  LineChart,
  LifeBuoy,
  Lightbulb,
  Medal,
  Megaphone,
  MessageCircleMore,
  Newspaper,
  CircleQuestionMark,
  Package,
  PiggyBank,
  Ruler,
  Scale,
  ArrowLeftRight,
  Warehouse,
  Settings,
  ShieldAlert,
  ShoppingBag,
  ShoppingCart,
  Calculator,
  Star,
  Store,
  Tag,
  Target,
  Ticket,
  Truck,
  Undo2,
  Users,
  Wallet,
  Route,
} from "lucide-react";
import type { Permission, PlanFeatureKey } from "@store-builder/api-client";
import type { Messages } from "@/i18n/LocaleContext";
import { hasAnyPermission } from "@/lib/permissions";
import {
  AI_ENABLED,
  BLOG_ENABLED,
  CUSTOMER_REFERRALS_ENABLED,
  EMAIL_CAMPAIGNS_ENABLED,
  GIFT_CARDS_ENABLED,
  LOYALTY_ENABLED,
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
  | "giftCards"
  | "blog"
  | "loyalty"
  | "offers"
  | "shipping"
  | "payments"
  | "website"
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
  | "activity";

/** Group headings. Separate from NavKey so a group and an item may share a name. */
export type NavGroupKey = "orders" | "products" | "customers" | "marketing" | "store" | "analytics" | "money";

/**
 * A count of waiting work shown on a row (lib/workCounts.ts): calls due now,
 * confirmed orders with no courier booked yet, unread messages.
 */
export type NavBadge = "toConfirm" | "toShip" | "unread" | "reviews";

export interface NavItem {
  /** Key into NAV_LABELS — the visible label is resolved per locale. */
  key: NavKey;
  to: string;
  icon: LucideIcon;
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
  /** A count of waiting work shown on the row (see NavBadge). */
  badge?: NavBadge;
  /**
   * A whole feature the store's plan holds (lib/usePlanFeatures): the entry
   * is left out while the plan lacks it and the server refuses it.
   */
  plan?: PlanFeatureKey;
}

export interface NavGroup {
  /** Stable id, used to persist the collapsed state. */
  id: string;
  /** Key into NAV_GROUP_LABELS, or null for an unheaded group. */
  labelKey: NavGroupKey | null;
  /** Drawn as part of the group before it: no heading and no hairline (see NAV_GROUPS). */
  flat?: boolean;
  items: NavItem[];
}

/**
 * Sidebar structure, one rule for every row:
 *
 *   - Fixed, at the top, the same for everyone: the work of every day, in the
 *     order it comes — Home, the orders and the calls to confirm them, the
 *     products and their reviews, the customers and their messages, then the
 *     numbers. A row that counts waiting work (`badge`) is always a row of
 *     its own, so the count is seen without opening anything.
 *   - Below a hairline, under a heading: growing the store (marketing, offers,
 *     the website), then the money that comes in.
 *   - Last: Settings and Support. Pages set up once and seldom opened again —
 *     payments, shipping, the plan, store settings — are tabs of Settings.
 *   - Everything else is a tab of the row it belongs to (`under`), never a row:
 *     lost orders, returns and fraud open from Orders, the reports from
 *     Analytics, discount codes from Offers.
 *   - What changes from member to member is their own pinned pages
 *     (SidebarShortcuts), drawn above all of this, and the switched-off
 *     features and pages their role cannot open, which are not drawn at all.
 *
 * A `flat` group is drawn as part of the one before it (no heading, no
 * hairline); its label still names it in the breadcrumb, the search and the
 * Home shortcuts.
 *
 * Every entry here must map to a route in App.tsx — the sidebar is not a
 * roadmap. Features the backend does not serve yet stay out until they do.
 */
export const NAV_GROUPS: NavGroup[] = [
  {
    id: "main",
    labelKey: null,
    items: [{ key: "overview", to: "/", icon: House }],
  },
  {
    id: "orders",
    labelKey: "orders",
    flat: true,
    items: [
      { key: "orders", to: "/orders", icon: ShoppingBag, badge: "toShip", requires: ["orders.view"] },
      { key: "abandonedCarts", to: "/abandoned-carts", under: "/orders", icon: ShoppingCart, requires: ["orders.view"] },
      { key: "returns", to: "/returns", under: "/orders", icon: Undo2, requires: ["orders.view"] },
      // Chargebacks on online payments only while the feature is switched on (lib/features).
      ...(PAYMENT_DISPUTES_ENABLED ? [{ key: "disputes" as const, to: "/disputes", under: "/orders", icon: Scale, requires: ["orders.view"] as Permission[] }] : []),
      // The till only while the feature is switched on (lib/features); ringing up a sale makes an order.
      ...(POS_ENABLED ? [{ key: "pos" as const, to: "/pos", under: "/orders", icon: Calculator, requires: ["orders.manage"] as Permission[] }] : []),
      { key: "fraud", to: "/fraud", under: "/orders", icon: ShieldAlert },
      { key: "confirmationQueue", to: "/confirmation-queue", icon: PhoneCall, badge: "toConfirm", requires: ["orders.confirm", "orders.manage"] },
    ],
  },
  {
    id: "products",
    labelKey: "products",
    flat: true,
    items: [
      { key: "catalog", to: "/catalog", icon: Package, requires: ["products.view"] },
      // Size charts only while the feature is switched on (lib/features).
      ...(SIZE_CHARTS_ENABLED ? [{ key: "sizeCharts" as const, to: "/size-charts", under: "/catalog", icon: Ruler, requires: ["products.view"] as Permission[] }] : []),
      // Stock locations and transfers only while the feature is switched on (lib/features).
      ...(STOCK_LOCATIONS_ENABLED
        ? [
            { key: "stockLocations" as const, to: "/stock-locations", under: "/catalog", icon: Warehouse, requires: ["inventory.view"] as Permission[] },
            { key: "stockTransfers" as const, to: "/stock-transfers", under: "/catalog", icon: ArrowLeftRight, requires: ["inventory.view"] as Permission[] },
          ]
        : []),
      { key: "digital", to: "/digital", under: "/catalog", icon: Download, requires: ["products.view"] },
      { key: "courses", to: "/courses", under: "/catalog", icon: GraduationCap, requires: ["products.view"] },
      { key: "media", to: "/media", under: "/catalog", icon: Images, requires: ["products.manage"] },
      { key: "shoppableImages", to: "/shoppable-images", under: "/catalog", icon: MousePointerClick, requires: ["products.view"] },
      { key: "reviews", to: "/reviews", icon: Star, badge: "reviews", requires: ["products.manage"], plan: "reviews" },
      // Shoppers' questions only while the feature is switched on (lib/features).
      ...(PRODUCT_QUESTIONS_ENABLED ? [{ key: "productQuestions" as const, to: "/questions", under: "/reviews", icon: CircleQuestionMark, requires: ["products.view"] as Permission[] }] : []),
    ],
  },
  {
    id: "customers",
    labelKey: "customers",
    flat: true,
    items: [
      { key: "customers", to: "/customers", icon: Users, requires: ["customers.view"] },
      // Points, levels, invites and store credit: one tab, only while one of them is switched on (lib/features).
      ...(REWARDS_HOME ? [{ key: "loyalty" as const, to: REWARDS_HOME, under: "/customers", icon: Medal, requires: ["customers.view"] as Permission[] }] : []),
      { key: "inbox", to: "/inbox", icon: MessageCircleMore, badge: "unread", requires: ["orders.confirm"] },
    ],
  },
  {
    id: "analytics",
    labelKey: "analytics",
    flat: true,
    items: [
      { key: "analytics", to: "/analytics", icon: BarChart3, requires: ["analytics.view"] },
      // The orders and products reports only while switched on (lib/features).
      ...(ORDER_PRODUCT_REPORTS_ENABLED
        ? [
            { key: "ordersReport" as const, to: "/analytics/orders", under: "/analytics", icon: ClipboardList, requires: ["analytics.view"] as Permission[] },
            { key: "productsReport" as const, to: "/analytics/products", under: "/analytics", icon: PackageSearch, requires: ["analytics.view"] as Permission[] },
          ]
        : []),
      { key: "realtime", to: "/analytics/realtime", under: "/analytics", icon: Activity, requires: ["analytics.view"] },
      { key: "webAnalytics", to: "/analytics/web", under: "/analytics", icon: LineChart, requires: ["analytics.view"] },
      // The store's visitors, only while the feature is switched on (lib/features).
      ...(VISITORS_ENABLED
        ? [{ key: "visitors" as const, to: "/analytics/visitors", under: "/analytics", icon: Footprints, requires: ["analytics.view"] as Permission[] }]
        : []),
      { key: "attribution", to: "/analytics/attribution", under: "/analytics", icon: Target, requires: ["analytics.view"] },
    ],
  },
  {
    id: "marketing",
    labelKey: "marketing",
    items: [
      { key: "marketing", to: "/marketing", icon: Megaphone, requires: ["workspace.manage"] },
      // Email campaigns only while the feature is switched on (lib/features); hidden while the plan lacks them.
      ...(EMAIL_CAMPAIGNS_ENABLED
        ? [{ key: "emailCampaigns" as const, to: "/marketing/email-campaigns", under: "/marketing", icon: Mail, requires: ["discounts.manage"] as Permission[], plan: "email_campaigns" as const }]
        : []),
      { key: "automations", to: "/automations", under: "/marketing", icon: Bot, requires: ["automations.manage"] },
      // AI studio only while the AI features are switched on (lib/features).
      ...(AI_ENABLED ? [{ key: "ai" as const, to: "/ai", under: "/marketing", icon: Sparkles, requires: ["products.manage", "website.edit", "funnels.manage", "orders.confirm"] as Permission[] }] : []),
      { key: "offers", to: "/offers", icon: Gift, requires: ["products.view"] },
      { key: "discounts", to: "/discounts", under: "/offers", icon: Tag, requires: ["discounts.manage"] },
      // Gift cards only while the feature is switched on (lib/features).
      ...(GIFT_CARDS_ENABLED ? [{ key: "giftCards" as const, to: "/gift-cards", under: "/offers", icon: Ticket, requires: ["discounts.manage"] as Permission[] }] : []),
    ],
  },
  {
    id: "store",
    labelKey: "store",
    flat: true,
    items: [
      { key: "website", to: "/website", icon: Globe, requires: ["website.edit"] },
      // The store blog only while the feature is switched on (lib/features).
      ...(BLOG_ENABLED ? [{ key: "blog" as const, to: "/blog", under: "/website", icon: Newspaper, requires: ["website.edit"] as Permission[] }] : []),
      { key: "funnels", to: "/funnels", under: "/website", icon: Route, requires: ["funnels.manage"] },
    ],
  },
  {
    id: "money",
    labelKey: "money",
    items: [
      { key: "profit", to: "/profit", icon: PiggyBank, requires: ["financial_reports.view"] },
      { key: "ads", to: "/ads", under: "/profit", icon: CircleDollarSign, requires: ["financial_reports.view"] },
      { key: "settlements", to: "/settlements", icon: Banknote, requires: ["financial_reports.view"] },
    ],
  },
  {
    id: "config",
    labelKey: null,
    items: [
      { key: "settings", to: "/settings", icon: Settings },
      { key: "storeSettings", to: "/store-settings", under: "/settings", icon: Store, requires: ["website.edit"] },
      { key: "payments", to: "/payments", under: "/settings", icon: Wallet, requires: ["workspace.manage"] },
      { key: "shipping", to: "/shipping", under: "/settings", icon: Truck, requires: ["shipping.manage", "tax.manage"] },
      { key: "subscription", to: "/subscription", under: "/settings", icon: CreditCard, requires: ["billing.manage"] },
      { key: "activity", to: "/activity", under: "/settings", icon: History, requires: ["audit_log.view"] },
      { key: "support", to: "/support", icon: LifeBuoy, requires: ["workspace.manage"] },
      { key: "services", to: "/services", under: "/support", icon: Handshake },
      { key: "suggestions", to: "/suggestions", under: "/support", icon: Lightbulb },
    ],
  },
];
/** An entry and the ones that share its row: the parent first, then its tabs, in the order of NAV_GROUPS. */
export function navFamily(item: NavItem): NavItem[] {
  const home = item.under ?? item.to;
  return NAV_ITEMS.filter((entry) => entry.to === home || entry.under === home);
}

/** The row of the side menu an entry is reached from: the first of its family the member can open. */
export function sidebarRow(item: NavItem, canSee: (item: NavItem) => boolean): NavItem | undefined {
  return navFamily(item).find(canSee);
}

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
  let best: NavItem | undefined;
  for (const item of NAV_ITEMS) {
    const match =
      item.to === "/"
        ? pathname === "/"
        : pathname === item.to || pathname.startsWith(`${item.to}/`);
    if (match && (!best || item.to.length > best.to.length)) best = item;
  }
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
    giftCards: "Gift cards",
    blog: "Blog",
    loyalty: "Loyalty & rewards",
    offers: "Offers",
    shipping: "Shipping & Tax",
    payments: "Payments",
    website: "Website",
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
    inbox: "WhatsApp inbox",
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
    storeSettings: "Store settings",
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
    giftCards: "بطاقات الهدايا",
    blog: "المدونة",
    loyalty: "الولاء والمكافآت",
    offers: "العروض",
    shipping: "الشحن والضرائب",
    payments: "المدفوعات",
    website: "الموقع",
    funnels: "مسارات البيع",
    analytics: "النظرة العامة والتقارير",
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
    inbox: "صندوق واتساب",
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
    storeSettings: "إعدادات المتجر",
  },
} satisfies Messages<NavKey>;

/** Group headings. Read with `useT(NAV_GROUP_LABELS)`. */
export const NAV_GROUP_LABELS = {
  en: {
    orders: "Orders",
    products: "Products",
    customers: "Customers",
    marketing: "Marketing & store",
    store: "Online store",
    analytics: "Analytics",
    money: "Money",
  },
  ar: {
    orders: "الطلبات",
    products: "المنتجات",
    customers: "العملاء",
    marketing: "التسويق والمتجر",
    store: "المتجر",
    analytics: "التحليلات",
    money: "الفلوس",
  },
} satisfies Messages<NavGroupKey>;
