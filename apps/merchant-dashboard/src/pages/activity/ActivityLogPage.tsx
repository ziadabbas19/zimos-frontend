import { useMemo, useState } from "react";
import { Button, cn } from "@store-builder/ui";
import { IconActivity, IconArrowLeft, IconCaretDown, IconFilter, IconRobot } from "@/components/icons";
import { activityLogList, type ActivityLogEntry } from "@store-builder/api-client";
import { rangeWindows } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useAsync } from "@/lib/useAsync";
import { useErrorMessage } from "@/lib/errorMessages";
import { formatDateTime } from "@/lib/format";
import { pluralOf } from "@/lib/plural";
import { fmt, textIn, useLocale, useT, type Locale, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { PageHeader } from "@/components/PageHeader";
import { DataState, SkeletonBar } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { LoadMore } from "@/components/LoadMore";
import { ViewLink } from "@/components/ViewLink";
import { ListPeriodPicker, type ListPeriod } from "@/components/date/PeriodPicker";
import { FilterChoice, FilterGroup, FilterSheet, ListToolbar } from "@/components/list";
import { ActiveFilters, type ActiveFilterChip } from "@/pages/orders/list/ActiveFilters";
import { dateFormat } from "@/lib/dates";

/**
 * Activity log: who did what in the store and when, newest
 * first, from the audit trail every change already writes.
 *
 * A timeline: the changes of a day lie on one sheet under the day's name
 * («النهارده», «امبارح», then the date), each as one sentence — who, what
 * they did — with its time at the end. The period is a row of chips; the
 * area and the person are in the one Filters sheet with it. A row that
 * touched an order, a product or a customer links to it, and a row that
 * recorded values folds them under «التفاصيل».
 */

const STRINGS = {
  en: {
    title: "Activity log",
    description: "Every change made in this store: who made it and when.",
    area: "Area",
    person: "Person",
    period: "Period",
    all: "Everything",
    everyone: "Everyone",
    today: "Today",
    yesterday: "Yesterday",
    areaChip: "Area: {name}",
    personChip: "By: {name}",
    emptyTitle: "Nothing recorded yet",
    emptyBody: "Changes made in the store will show here.",
    noMatchTitle: "No change matches these filters",
    noMatchBody: "Try a longer period, another area or another person.",
    clearFilters: "Clear the filters",
    system: "System",
    sentence: "{who} — {what}",
    details: "Details",
    hideDetails: "Hide details",
    detailsOf: "Details of: {what}",
    openOrder: "Open the order",
    openProduct: "Open the product",
    openCustomer: "Open the customer",
    before: "Before",
    after: "After",
    from: "From",
    apply_one: "Show 1 change",
    apply_other: "Show {n} changes",
    applyMore: "Show the changes",
    loading: "Loading the log…",
    "area.order": "Orders",
    "area.shipment": "Shipments",
    "area.product": "Products",
    "area.customer": "Customers",
    "area.discount": "Discounts",
    "area.membership": "Team",
    "area.role": "Roles",
    "area.workspace": "Store settings",
    "area.funnel": "Funnels",
    "area.website": "Store design",
    "area.webhook": "Webhooks",
    "area.api_key": "API keys",
    "area.app": "Apps",
    "area.support": "Support access",
    "area.automation": "Automations",
  },
  ar: {
    title: "سجل النشاط",
    description: "كل تغيير حدث في المتجر: من أجراه ومتى.",
    area: "القسم",
    person: "الشخص",
    period: "الفترة",
    all: "الكل",
    everyone: "الكل",
    today: "اليوم",
    yesterday: "أمس",
    areaChip: "القسم: {name}",
    personChip: "المنفّذ: {name}",
    emptyTitle: "لا يوجد شيء مسجّل بعد",
    emptyBody: "ستظهر هنا التغييرات التي تُجرى في المتجر.",
    noMatchTitle: "لا يوجد تغيير مطابق لهذه الفلاتر",
    noMatchBody: "جرّب فترة أطول، أو قسمًا آخر، أو شخصًا آخر.",
    clearFilters: "مسح الفلاتر",
    system: "النظام",
    sentence: "{who} — {what}",
    details: "التفاصيل",
    hideDetails: "إخفاء التفاصيل",
    detailsOf: "تفاصيل: {what}",
    openOrder: "فتح الطلب",
    openProduct: "فتح المنتج",
    openCustomer: "فتح صفحة العميل",
    before: "قبل",
    after: "بعد",
    from: "من",
    apply_one: "عرض تغيير واحد",
    apply_two: "عرض تغييرين",
    apply_few: "عرض {n} تغييرات",
    apply_other: "عرض {n} تغييرًا",
    applyMore: "عرض التغييرات",
    loading: "جارٍ تحميل السجل…",
    "area.order": "الطلبات",
    "area.shipment": "الشحنات",
    "area.product": "المنتجات",
    "area.customer": "العملاء",
    "area.discount": "الخصومات",
    "area.membership": "الفريق",
    "area.role": "الأدوار",
    "area.workspace": "إعدادات المتجر",
    "area.funnel": "مسارات البيع",
    "area.website": "تصميم المتجر",
    "area.webhook": "روابط الربط (Webhooks)",
    "area.api_key": "مفاتيح الـ API",
    "area.app": "التطبيقات",
    "area.support": "إذن الدعم",
    "area.automation": "الأتمتة",
  },
} satisfies Messages;

const AREAS = ["order", "shipment", "product", "customer", "discount", "membership", "role", "workspace", "funnel", "website", "webhook", "api_key", "app", "support", "automation"];
const PAGE = 40;

/**
 * The records a row can open. The audit trail names the model it touched
 * (`entityType`, "Order") and that record's id; the other models have no page
 * of their own to go to.
 */
const RECORDS = new Map<string, { path: string; label: "openOrder" | "openProduct" | "openCustomer" }>([
  ["Order", { path: "/orders", label: "openOrder" }],
  ["Product", { path: "/catalog", label: "openProduct" }],
  ["Customer", { path: "/customers", label: "openCustomer" }],
]);
// A deleted record has no page left to open.
const REMOVED = /\.(delete|deleted|delete_permanent|bulk_deleted)$/;

/** The API lists backwards from a moment: the end of the period where it has passed. */
function windowOf(period: ListPeriod): { from?: string; before?: string } {
  if (period === "any") return {};
  const { from, to } = rangeWindows(period).current;
  return { from, before: Date.parse(to) < Date.now() ? to : undefined };
}

/**
 * Names for the audit codes the backend writes ("entity.verb"): the entity by
 * the code's first part, the verb by the rest. A part missing here shows as its
 * own words, untranslated, until it is added.
 */
type Name = { en: string; ar: string };

const ENTITIES: Record<string, Name> = {
  // Done by the Zimos team on this store
  admin: { en: "Admin", ar: "إدارة المنصة" },
  // Orders
  order: { en: "Order", ar: "الطلب" },
  order_email: { en: "Order email", ar: "إيميلات الطلبات" },
  order_rules: { en: "Order rules", ar: "قواعد الطلبات" },
  confirmation_task: { en: "Confirmation task", ar: "تأكيد الطلب" },
  checkout_session: { en: "Checkout session", ar: "الطلب المفقود" },
  shipment: { en: "Shipment", ar: "الشحنة" },
  return: { en: "Return", ar: "المرتجع" },
  settlement: { en: "Settlement", ar: "التسوية" },
  blocklist: { en: "Blocklist", ar: "قائمة الحظر" },
  // Products
  product: { en: "Product", ar: "المنتج" },
  variant: { en: "Variant", ar: "المتغير" },
  inventory: { en: "Inventory", ar: "المخزون" },
  collection: { en: "Collection", ar: "المجموعة" },
  bundle: { en: "Bundle", ar: "الباقة" },
  review: { en: "Review", ar: "التقييم" },
  media: { en: "Media", ar: "مكتبة الصور" },
  digital_file: { en: "Digital file", ar: "الملف الرقمي" },
  digital_delivery: { en: "Digital delivery", ar: "تسليم المنتج الرقمي" },
  digital_grant: { en: "Digital grant", ar: "صلاحية التحميل" },
  license_codes: { en: "License codes", ar: "أكواد الترخيص" },
  course: { en: "Course", ar: "الكورس" },
  subscription: { en: "Subscription", ar: "الاشتراك" },
  product_economics: { en: "Product economics", ar: "تكاليف المنتج" },
  product_feed: { en: "Product feed", ar: "ملف المنتجات" },
  // Customers
  customer: { en: "Customer", ar: "العميل" },
  contact: { en: "Contact", ar: "جهة الاتصال" },
  segment: { en: "Segment", ar: "الشريحة" },
  newsletter: { en: "Newsletter", ar: "النشرة البريدية" },
  form_submission: { en: "Form submission", ar: "رسالة النموذج" },
  whatsapp: { en: "WhatsApp", ar: "واتساب" },
  whatsapp_campaign: { en: "WhatsApp campaign", ar: "حملة واتساب" },
  // Marketing
  discount: { en: "Discount", ar: "الخصم" },
  offer: { en: "Offer", ar: "العرض" },
  upsell_rule: { en: "Upsell rule", ar: "عرض بعد الشراء" },
  order_bump: { en: "Order bump", ar: "العرض الإضافي" },
  cross_sell: { en: "Cross sell", ar: "المنتجات المقترحة" },
  exit_downsell: { en: "Exit downsell", ar: "نافذة الخروج" },
  social_proof: { en: "Social proof", ar: "إشعارات المبيعات" },
  automation: { en: "Automation", ar: "الأتمتة" },
  affiliate: { en: "Affiliate", ar: "المسوّق بالعمولة" },
  ad_spend: { en: "Ad spend", ar: "الإنفاق الإعلاني" },
  tracking_pixel: { en: "Tracking pixel", ar: "البيكسل" },
  tracking: { en: "Tracking", ar: "التتبع" },
  ai: { en: "AI", ar: "الذكاء الاصطناعي" },
  // Store
  workspace: { en: "Workspace", ar: "المتجر" },
  website: { en: "Website", ar: "الموقع" },
  page: { en: "Page", ar: "الصفحة" },
  saved_section: { en: "Saved section", ar: "القسم المحفوظ" },
  funnel: { en: "Funnel", ar: "مسار البيع" },
  split_test: { en: "Split test", ar: "اختبار A/B" },
  geo_redirect: { en: "Geo redirect", ar: "التحويل حسب الدولة" },
  shoppable_image: { en: "Shoppable image", ar: "الصورة التفاعلية" },
  domain: { en: "Domain", ar: "الدومين" },
  custom_code: { en: "Custom code", ar: "الكود المخصص" },
  translation: { en: "Translation", ar: "الترجمة" },
  // Money and shipping
  payment_gateway: { en: "Payment gateway", ar: "بوابة الدفع" },
  payment_methods: { en: "Payment methods", ar: "طرق الدفع" },
  payment_rules: { en: "Payment rules", ar: "قواعد الدفع" },
  manual_transfer: { en: "Manual transfer", ar: "التحويل البنكي" },
  saved_payment_method: { en: "Saved payment method", ar: "وسيلة الدفع المحفوظة" },
  currencies: { en: "Currencies", ar: "العملات" },
  tax_rate: { en: "Tax rate", ar: "الضريبة" },
  shipping: { en: "Shipping", ar: "الشحن" },
  shipping_zone: { en: "Shipping zone", ar: "منطقة الشحن" },
  shipping_rate: { en: "Shipping rate", ar: "سعر الشحن" },
  shipping_weight_tiers: { en: "Shipping weight tiers", ar: "شرائح الوزن" },
  shipping_zone_tier_prices: { en: "Shipping zone tier prices", ar: "أسعار شرائح الوزن" },
  carrier_account: { en: "Carrier account", ar: "حساب شركة الشحن" },
  dropship: { en: "Dropship", ar: "مورّد الدروبشيبنج" },
  billing_invoice: { en: "Billing invoice", ar: "فاتورة الاشتراك" },
  billing_payment: { en: "Billing payment", ar: "دفع الاشتراك" },
  // Actions added since the first list.
  announcement: { en: "Announcement", ar: "إعلانات المنصة" },
  blog: { en: "Blog", ar: "المدونة" },
  cart_rewards: { en: "Cart rewards", ar: "مكافآت السلة" },
  combo: { en: "Combo", ar: "باقة المنتجات" },
  courier: { en: "Courier", ar: "مندوب التوصيل" },
  customer_referrals: { en: "Customer referrals", ar: "ترشيحات العملاء" },
  delivery_zone: { en: "Delivery zone", ar: "منطقة التوصيل" },
  email_campaign: { en: "Email campaign", ar: "حملة البريد الإلكتروني" },
  email_signup: { en: "Email signup", ar: "الاشتراك في النشرة" },
  email_suppression: { en: "Email suppression", ar: "إيقاف البريد الإلكتروني لعميل" },
  exchange_rate: { en: "Exchange rate", ar: "سعر الصرف" },
  analytics_annotation: { en: "Analytics annotation", ar: "ملاحظة على التحليلات" },
  gift_card: { en: "Gift card", ar: "بطاقة الهدية" },
  gift_cards: { en: "Gift cards", ar: "بطاقات الهدايا" },
  gift_options: { en: "Gift options", ar: "خيارات الهدية" },
  holiday_mode: { en: "Holiday mode", ar: "وضع الإجازة" },
  loyalty: { en: "Loyalty", ar: "نقاط الولاء" },
  payment_dispute: { en: "Payment dispute", ar: "الاعتراض على الدفع" },
  payment_method: { en: "Payment method", ar: "طريقة الدفع" },
  payment_proof: { en: "Payment proof", ar: "إثبات التحويل" },
  platform: { en: "Platform", ar: "المنصة" },
  platform_blocklist: { en: "Platform blocklist", ar: "قائمة حظر المنصة" },
  product_question: { en: "Product question", ar: "سؤال على منتج" },
  redirect: { en: "Redirect", ar: "تحويل الروابط" },
  scheduled_reports: { en: "Scheduled reports", ar: "التقارير المجدولة" },
  size_chart: { en: "Size chart", ar: "جدول المقاسات" },
  spec_key: { en: "Spec key", ar: "المواصفة" },
  stock_location: { en: "Stock location", ar: "مكان التخزين" },
  stock_transfer: { en: "Stock transfer", ar: "نقل المخزون" },
  store_credit: { en: "Store credit", ar: "رصيد المتجر" },
  store_payment_method: { en: "Store payment method", ar: "طريقة الدفع" },
  suggestion: { en: "Suggestion", ar: "الاقتراح" },
  vip_tiers: { en: "VIP tiers", ar: "مستويات العملاء" },
  wallet: { en: "Wallet", ar: "رصيد الاشتراك" },
  // Team, access and integrations
  membership: { en: "Membership", ar: "عضو الفريق" },
  role: { en: "Role", ar: "الدور" },
  notification_preferences: { en: "Notification preferences", ar: "الإشعارات" },
  api_key: { en: "API key", ar: "مفتاح الـ API" },
  webhook: { en: "Webhook", ar: "روابط الربط (Webhooks)" },
  webhook_endpoint: { en: "Webhook endpoint", ar: "رابط الربط (Webhook)" },
  app: { en: "App", ar: "التطبيق" },
  integration: { en: "Integration", ar: "الربط" },
  support: { en: "Support", ar: "إذن الدعم" },
  support_ticket: { en: "Support ticket", ar: "تذكرة الدعم" },
  // Areas added since the first list (re-audit N-14: no English names in the Arabic log).
  address_autocomplete: { en: "Address autocomplete", ar: "اقتراحات العنوان" },
  agent_commission: { en: "Agent commission", ar: "عمولة الوكيل" },
  auth: { en: "Auth", ar: "تسجيل الدخول" },
  carrier_region_map: { en: "Carrier region map", ar: "ربط المناطق بشركة الشحن" },
  email_marketing: { en: "Email marketing", ar: "التسويق بالبريد الإلكتروني" },
  lost_order: { en: "Lost order", ar: "الطلب المفقود" },
  product_test: { en: "Product test", ar: "اختبار المنتج" },
  referral_code: { en: "Referral code", ar: "كود الإحالة" },
  referral_payout: { en: "Referral payout", ar: "صرف عمولة الإحالة" },
  service_listing: { en: "Service listing", ar: "الخدمة" },
  sheets: { en: "Sheets", ar: "جوجل شيتس" },
  shipment_batch: { en: "Shipment batch", ar: "الحجز الجماعي للشحن" },
  shopper_accounts: { en: "Shopper accounts", ar: "حسابات العملاء" },
  shopper_returns: { en: "Shopper returns", ar: "مرتجعات العملاء" },
  store_place: { en: "Store place", ar: "المنطقة" },
  storefront_texts: { en: "Storefront texts", ar: "نصوص المتجر" },
  template: { en: "Template", ar: "القالب" },
  template_version: { en: "Template version", ar: "نسخة القالب" },
  theme: { en: "Theme", ar: "الثيم" },
  plan: { en: "Plan", ar: "الباقة" },
  user: { en: "User", ar: "الحساب" },
};

const VERBS: Record<string, Name> = {
  // Any entity
  create: { en: "created", ar: "إنشاء" },
  update: { en: "edited", ar: "تعديل" },
  delete: { en: "deleted", ar: "حذف" },
  deleted: { en: "deleted", ar: "حذف" },
  delete_permanent: { en: "deleted for good", ar: "حذف نهائي" },
  add: { en: "added", ar: "إضافة" },
  remove: { en: "removed", ar: "إزالة" },
  save: { en: "saved", ar: "حفظ" },
  replace: { en: "replace", ar: "استبدال" },
  duplicate: { en: "duplicated", ar: "تكرار" },
  copy: { en: "copy", ar: "حفظ نسخة" },
  duplicated: { en: "duplicated", ar: "تكرار" },
  import: { en: "imported", ar: "استيراد" },
  imported: { en: "imported", ar: "استيراد" },
  export: { en: "exported", ar: "تصدير" },
  upload: { en: "uploaded", ar: "رفع" },
  sync: { en: "sync", ar: "مزامنة" },
  publish: { en: "published", ar: "نشر" },
  unpublish: { en: "unpublished", ar: "إلغاء النشر" },
  rollback: { en: "rollback", ar: "رجوع لنسخة سابقة" },
  share: { en: "share", ar: "مشاركة" },
  unshare: { en: "unshare", ar: "إلغاء المشاركة" },
  archive: { en: "archived", ar: "أرشفة" },
  unarchive: { en: "taken out of the archive", ar: "استرجاع من الأرشيف" },
  restore: { en: "restored", ar: "استرجاع" },
  reorder: { en: "reordered", ar: "إعادة ترتيب" },
  settings: { en: "settings edited", ar: "تعديل الإعدادات" },
  settings_update: { en: "settings edited", ar: "تعديل الإعدادات" },
  defaults_update: { en: "defaults update", ar: "تعديل القيم الافتراضية" },
  status_change: { en: "status changed", ar: "تغيير الحالة" },
  bulk_create: { en: "created in bulk", ar: "إنشاء بالجملة" },
  bulk_update: { en: "edited in bulk", ar: "تعديل بالجملة" },
  start: { en: "start", ar: "بدء" },
  pause: { en: "pause", ar: "إيقاف مؤقت" },
  resume: { en: "resume", ar: "استئناف" },
  cancel: { en: "cancel", ar: "إلغاء" },
  approve: { en: "approve", ar: "قبول" },
  reject: { en: "reject", ar: "رفض" },
  confirm: { en: "confirm", ar: "تأكيد" },
  activate: { en: "switched on", ar: "تفعيل" },
  deactivate: { en: "switched off", ar: "إيقاف" },
  suspend: { en: "suspend", ar: "إيقاف" },
  reactivate: { en: "reactivate", ar: "إعادة تفعيل" },
  connect: { en: "connected", ar: "ربط" },
  disconnect: { en: "disconnected", ar: "فصل" },
  install: { en: "installed", ar: "تثبيت" },
  uninstall: { en: "uninstalled", ar: "إلغاء التثبيت" },
  external_install: { en: "external install", ar: "تثبيت تطبيق خارجي" },
  external_uninstall: { en: "external uninstall", ar: "إلغاء تثبيت تطبيق خارجي" },
  assign: { en: "assign", ar: "تعيين" },
  unassign: { en: "unassign", ar: "إلغاء التعيين" },
  verify: { en: "verify", ar: "تحقق" },
  test: { en: "test", ar: "إرسال تجريبي" },
  request: { en: "request", ar: "طلب" },
  apply: { en: "apply", ar: "تطبيق" },
  reply: { en: "reply", ar: "رد" },
  admin_reply: { en: "admin reply", ar: "رد من الدعم" },
  submit: { en: "submit", ar: "إرسال" },
  resubmit: { en: "resubmit", ar: "إعادة إرسال" },
  subscribe: { en: "subscribe", ar: "اشتراك" },
  renew: { en: "renew", ar: "تجديد" },
  revoke: { en: "revoked", ar: "إلغاء" },
  deliver: { en: "deliver", ar: "تسليم" },
  refund: { en: "refunded", ar: "استرداد" },
  charge: { en: "charge", ar: "تحصيل مبلغ" },
  payout: { en: "payout", ar: "صرف العمولة" },
  winner: { en: "winner", ar: "اختيار الفائز" },
  adjust: { en: "quantity changed", ar: "تعديل الكمية" },
  // Orders, shipments, returns
  confirmation_state_change: { en: "confirmation changed", ar: "تغيير حالة التأكيد" },
  financial_state_change: { en: "payment status changed", ar: "تغيير حالة الدفع" },
  fulfillment_state_change: { en: "delivery status changed", ar: "تغيير حالة التنفيذ" },
  items_update: { en: "products edited", ar: "تعديل المنتجات" },
  meta_update: { en: "details edited", ar: "تعديل البيانات" },
  note_add: { en: "note added", ar: "إضافة ملاحظة" },
  note_delete: { en: "note deleted", ar: "حذف ملاحظة" },
  reopen: { en: "reopen", ar: "إعادة فتح" },
  reopened_after_payment: { en: "reopened after payment", ar: "إعادة فتح بعد الدفع" },
  blocked: { en: "blocked", ar: "حظر" },
  blocked_and_cancelled: { en: "blocked and cancelled", ar: "حظر وإلغاء" },
  risk_approved: { en: "risk approved", ar: "قبول بعد المراجعة" },
  switched_to_cod: { en: "switched to COD", ar: "تحويل للدفع عند الاستلام" },
  payment_link_create: { en: "payment link create", ar: "إنشاء رابط دفع" },
  payment_received: { en: "payment received", ar: "استلام الدفع" },
  payment_expired: { en: "payment expired", ar: "انتهاء مهلة الدفع" },
  refund_requested: { en: "refund requested", ar: "طلب استرداد" },
  refund_failed: { en: "refund failed", ar: "فشل الاسترداد" },
  upsell_accepted: { en: "upsell accepted", ar: "قبول عرض بعد الشراء" },
  funnel_offer_merged: { en: "funnel offer merged", ar: "دمج عرض مسار البيع في الطلب" },
  funnel_offer_separate: { en: "funnel offer separate", ar: "عرض مسار البيع كطلب مستقل" },
  claim: { en: "claim", ar: "استلام" },
  release: { en: "release", ar: "إرجاع للقائمة" },
  correct: { en: "correct", ar: "تصحيح النتيجة" },
  lock_expired: { en: "lock expired", ar: "انتهاء مهلة الاستلام" },
  recovery_update: { en: "recovery update", ar: "تعديل حالة الاسترجاع" },
  converted: { en: "converted", ar: "تحوّل إلى طلب" },
  restock: { en: "restock", ar: "إعادة إلى المخزون" },
  booking_not_saved: { en: "booking not saved", ar: "حجز لم يُحفظ" },
  carrier_cancel_unconfirmed: { en: "carrier cancel unconfirmed", ar: "إلغاء لم تؤكده شركة الشحن" },
  statement_import: { en: "statement import", ar: "استيراد كشف" },
  entry_added: { en: "entry added", ar: "إضافة للقائمة" },
  entry_removed: { en: "entry removed", ar: "إزالة من القائمة" },
  push_order: { en: "push order", ar: "إرسال طلب" },
  // Customers and messages
  reveal_sensitive: { en: "private details shown", ar: "عرض البيانات الحساسة" },
  blacklist_change: { en: "blacklist change", ar: "تغيير الحظر" },
  address_add: { en: "address added", ar: "إضافة عنوان" },
  address_update: { en: "address edited", ar: "تعديل عنوان" },
  "marketing_consent.withdrawn": { en: "marketing consent withdrawn", ar: "سحب الموافقة على التسويق" },
  reported_spam: { en: "reported spam", ar: "بلاغ عن رسائل مزعجة" },
  tags_set: { en: "tags set", ar: "تعديل الوسوم" },
  bulk_tag: { en: "bulk tag", ar: "وسوم بالجملة" },
  "conversation.assign": { en: "conversation assign", ar: "تعيين محادثة" },
  "quick_reply.create": { en: "quick reply create", ar: "إنشاء رد سريع" },
  "quick_reply.update": { en: "quick reply update", ar: "تعديل رد سريع" },
  "quick_reply.delete": { en: "quick reply delete", ar: "حذف رد سريع" },
  // Products and what they sell
  add_product: { en: "add product", ar: "إضافة منتج" },
  remove_product: { en: "remove product", ar: "إزالة منتج" },
  reorder_products: { en: "reorder products", ar: "إعادة ترتيب المنتجات" },
  reorder_variants: { en: "reorder variants", ar: "إعادة ترتيب المتغيرات" },
  set_products: { en: "set products", ar: "تحديد المنتجات" },
  billing_plan_set: { en: "billing plan set", ar: "تحديد خطة الاشتراك" },
  create_manual: { en: "create manual", ar: "إضافة يدوية" },
  delete_manual: { en: "delete manual", ar: "حذف يدوي" },
  enroll_manual: { en: "enroll manual", ar: "تسجيل طالب يدويًا" },
  enrollment_revoke: { en: "enrollment revoke", ar: "إلغاء تسجيل طالب" },
  enrollment_restore: { en: "enrollment restore", ar: "استرجاع تسجيل طالب" },
  outline_save: { en: "outline save", ar: "حفظ المحتوى" },
  // Store, funnels and tracking
  "step.create": { en: "step added", ar: "إضافة خطوة" },
  "step.update": { en: "step edited", ar: "تعديل خطوة" },
  "step.delete": { en: "step deleted", ar: "حذف خطوة" },
  "edge.create": { en: "steps linked", ar: "ربط خطوتين" },
  "edge.update": { en: "link between steps edited", ar: "تعديل ربط الخطوات" },
  "edge.delete": { en: "link between steps removed", ar: "حذف ربط الخطوات" },
  "branding.update": { en: "branding update", ar: "تعديل الشعار والهوية" },
  ssl_check: { en: "SSL check", ar: "فحص شهادة SSL" },
  pricing_mode: { en: "pricing mode", ar: "تغيير طريقة التسعير" },
  rates_refresh: { en: "rates refresh", ar: "تحديث أسعار الصرف" },
  test_event: { en: "test event", ar: "إرسال حدث تجريبي" },
  "purchase_timing.update": { en: "purchase timing update", ar: "تعديل توقيت حدث الشراء" },
  "server_pixels.connect": { en: "server pixels connect", ar: "ربط أحداث السيرفر" },
  "server_pixels.disconnect": { en: "server pixels disconnect", ar: "فصل أحداث السيرفر" },
  "whatsapp.connect": { en: "WhatsApp connect", ar: "ربط واتساب" },
  "whatsapp.disconnect": { en: "WhatsApp disconnect", ar: "فصل واتساب" },
  // Team and access
  invite: { en: "invite", ar: "دعوة" },
  invite_resend: { en: "invite resend", ar: "إعادة إرسال الدعوة" },
  role_change: { en: "role change", ar: "تغيير الدور" },
  shortcuts_set: { en: "shortcuts set", ar: "تعديل الاختصارات" },
  home_shortcuts_set: { en: "home shortcuts set", ar: "تعديل اختصارات الصفحة الرئيسية" },
  home_shortcuts_reset: { en: "home shortcuts reset", ar: "استعادة اختصارات الصفحة الرئيسية" },
  rotate_secret: { en: "rotate secret", ar: "تغيير مفتاح التوقيع" },
  auto_disable: { en: "auto disable", ar: "إيقاف تلقائي" },
  resend_orders: { en: "resend orders", ar: "إعادة إرسال الطلبات" },
  access_grant: { en: "access grant", ar: "منح" },
  access_revoke: { en: "access revoke", ar: "إنهاء" },
  access_used: { en: "access used", ar: "استخدام" },
  // The store's own subscription
  trial_start: { en: "trial start", ar: "بدء الفترة التجريبية" },
  draft_released: { en: "draft released", ar: "بدء الاشتراك مع تشغيل المتجر" },
  special_terms_grant: { en: "special terms grant", ar: "منح شروط خاصة" },
  free_plan_activate: { en: "free plan activate", ar: "تفعيل الخطة المجانية" },
  billing_cycle_change: { en: "billing cycle change", ar: "تغيير مدة الاشتراك" },
  "subscription.update": { en: "subscription update", ar: "تعديل الاشتراك" },
  cancel_by_customer: { en: "cancel by customer", ar: "إلغاء من العميل" },
  referral_code_attach: { en: "referral code attach", ar: "إضافة كود إحالة" },
  record_payment: { en: "record payment", ar: "تسجيل دفعة" },
  reverse_payment: { en: "reverse payment", ar: "إلغاء دفعة" },
  refund_reported: { en: "refund reported", ar: "تسجيل استرداد" },
  // Actions added since the first list.
  account_connect: { en: "account connect", ar: "ربط الحساب" },
  account_disconnect: { en: "account disconnect", ar: "فصل الحساب" },
  account_settings_update: { en: "account settings update", ar: "تعديل إعدادات الحساب" },
  ai_apply: { en: "AI changes applied", ar: "تطبيق اقتراح الذكاء الاصطناعي" },
  app_update: { en: "app update", ar: "تعديل التطبيق" },
  apply_policies: { en: "apply policies", ar: "تطبيق السياسات" },
  auto_booking_failed: { en: "auto booking failed", ar: "فشل الحجز التلقائي" },
  auto_renew: { en: "auto renew", ar: "التجديد التلقائي" },
  backfill: { en: "backfill", ar: "استكمال البيانات" },
  base_change: { en: "base change", ar: "تغيير الأساس" },
  booking_update: { en: "booking update", ar: "تعديل الحجز" },
  bot_settings_update: { en: "bot settings update", ar: "تعديل إعدادات البوت" },
  bulk_deleted: { en: "bulk deleted", ar: "حذف جماعي" },
  card_update_by_customer: { en: "card update by customer", ar: "تحديث البطاقة من العميل" },
  "carrier_region_map.reset": { en: "carrier region map reset", ar: "العودة إلى الربط الافتراضي" },
  "carrier_region_map.update": { en: "carrier region map update", ar: "تعديل الربط" },
  connection_create: { en: "connection create", ar: "إضافة ربط" },
  connection_delete: { en: "connection delete", ar: "حذف ربط" },
  connection_update: { en: "connection update", ar: "تعديل ربط" },
  education_links_update: { en: "education links update", ar: "تعديل روابط التعليم" },
  email_change: { en: "email change", ar: "تغيير البريد الإلكتروني" },
  email_change_cancel: { en: "email change cancel", ar: "إلغاء تغيير البريد الإلكتروني" },
  email_change_request: { en: "email change request", ar: "طلب تغيير البريد الإلكتروني" },
  forward_failed: { en: "forward failed", ar: "فشل التحويل" },
  html_block_update: { en: "HTML block update", ar: "تعديل كود HTML" },
  login: { en: "login", ar: "تسجيل الدخول" },
  mark_paid: { en: "mark paid", ar: "تعليم كمدفوع" },
  merchant_join: { en: "merchant join", ar: "انضمام تاجر" },
  options_update: { en: "options update", ar: "تعديل الخيارات" },
  other_sessions_ended: { en: "other sessions ended", ar: "تسجيل الخروج من الأجهزة الأخرى" },
  override_remove: { en: "override remove", ar: "إلغاء التخصيص" },
  password_reset: { en: "password reset", ar: "تغيير كلمة المرور" },
  password_reset_sms: { en: "password reset by SMS", ar: "تغيير كلمة المرور برسالة" },
  phone_verified: { en: "phone verified", ar: "تأكيد رقم الهاتف" },
  plan_select: { en: "plan select", ar: "اختيار الباقة" },
  prices: { en: "prices", ar: "تعديل الأسعار" },
  profile_create: { en: "profile create", ar: "إضافة ملف" },
  profile_delete: { en: "profile delete", ar: "حذف ملف" },
  profile_products: { en: "profile products", ar: "منتجات الملف" },
  profile_update: { en: "profile update", ar: "تعديل ملف" },
  purchase: { en: "purchase", ar: "شراء" },
  queue_job_retry: { en: "queue job retry", ar: "إعادة المحاولة" },
  referral_program_update: { en: "referral program update", ar: "تعديل برنامج الإحالة" },
  refresh_reuse_detected: { en: "refresh reuse detected", ar: "إنهاء كل الجلسات: رمز دخول استُخدم مرتين" },
  register: { en: "register", ar: "إنشاء حساب" },
  request_by_shopper: { en: "request by shopper", ar: "طلب من العميل" },
  reset: { en: "reset", ar: "العودة إلى الافتراضي" },
  retry: { en: "retry", ar: "إعادة المحاولة" },
  reveal_phone: { en: "reveal phone", ar: "إظهار الرقم" },
  revoke_all_sessions: { en: "revoke all sessions", ar: "تسجيل الخروج من كل الأجهزة" },
  revoke_session: { en: "revoke session", ar: "إنهاء جلسة" },
  sandbox_advance: { en: "sandbox advance", ar: "تقديم حالة تجريبية" },
  sender_update: { en: "sender update", ar: "تعديل المرسل" },
  shipment_draft: { en: "shipment draft", ar: "مسودة شحنة" },
  shipment_draft_discard: { en: "shipment draft discard", ar: "إلغاء مسودة الشحنة" },
  status_update: { en: "status update", ar: "تعديل الحالة" },
  store_app_update: { en: "store app update", ar: "تعديل تطبيق المتجر" },
  trusted_devices_forget: { en: "trusted devices forget", ar: "نسيان الأجهزة الموثوقة" },
  two_factor_backup_code_used: { en: "two factor backup code used", ar: "استخدام كود احتياطي" },
  two_factor_backup_codes: { en: "two factor backup codes", ar: "أكواد احتياطية جديدة" },
  two_factor_disable: { en: "two factor disable", ar: "إيقاف التحقق بخطوتين" },
  two_factor_enable: { en: "two factor enable", ar: "تفعيل التحقق بخطوتين" },
  user_two_factor_reset: { en: "user two factor reset", ar: "إعادة ضبط التحقق بخطوتين" },
  "verify.confirm": { en: "verify confirm", ar: "تأكيد التحقق" },
  "verify.fail": { en: "verify fail", ar: "فشل التحقق" },
  "verify.send": { en: "verify send", ar: "إرسال كود التحقق" },
  whatsapp_confirm: { en: "WhatsApp confirm", ar: "تأكيد عبر واتساب" },
  whatsapp_sent: { en: "WhatsApp sent", ar: "إرسال واتساب" },
  set: { en: "set", ar: "تحديد" },
  "account_code.send": { en: "account code send", ar: "إرسال كود التأكيد" },
  account_update: { en: "account update", ar: "تعديل الحساب" },
  analytics_targets_set: { en: "analytics targets set", ar: "تحديد أهداف التحليلات" },
  answer: { en: "answer", ar: "رد" },
  bulk_delete: { en: "bulk delete", ar: "حذف بالجملة" },
  category_delete: { en: "category delete", ar: "حذف تصنيف" },
  dispute_opened: { en: "dispute opened", ar: "اعتراض العميل على الدفع" },
  "email.change": { en: "email change", ar: "تغيير البريد الإلكتروني" },
  invite_accept: { en: "invite accept", ar: "قبول الدعوة" },
  issue: { en: "issue", ar: "إصدار" },
  lift: { en: "lift", ar: "إلغاء الإيقاف" },
  manual_payment_approved: { en: "manual payment approved", ar: "قبول التحويل" },
  manual_payment_rejected: { en: "manual payment rejected", ar: "رفض التحويل" },
  manual_payment_submitted: { en: "manual payment submitted", ar: "استلام إثبات التحويل" },
  manual_pricing_expired: { en: "manual pricing expired", ar: "انتهاء السعر الخاص" },
  "marketing_consent.given": { en: "marketing consent given", ar: "الموافقة على التسويق" },
  "name.change": { en: "name change", ar: "تغيير الاسم" },
  option_rename: { en: "option rename", ar: "تغيير اسم خيار" },
  pay_per_order: { en: "pay per order", ar: "الدفع لكل طلب" },
  "phone.change": { en: "phone change", ar: "تغيير رقم الهاتف" },
  plan_change: { en: "plan change", ar: "تغيير الخطة" },
  plan_move_complete: { en: "plan move complete", ar: "إتمام تغيير الخطة" },
  plan_move_late_applied: { en: "plan move late applied", ar: "تطبيق تغيير الخطة بعد الدفع" },
  plan_move_payment_credited: { en: "plan move payment credited", ar: "إضافة الدفعة إلى الرصيد" },
  plan_move_request: { en: "plan move request", ar: "طلب تغيير الخطة" },
  plan_move_void: { en: "plan move void", ar: "إلغاء طلب تغيير الخطة" },
  plan_switch_payment_unapplied: { en: "plan switch payment unapplied", ar: "دفعة لم تُطبَّق على الخطة" },
  pos_status: { en: "POS sale status changed", ar: "تغيير حالة بيع نقطة البيع" },
  post_delete: { en: "post delete", ar: "حذف مقال" },
  preorder: { en: "preorder", ar: "تعديل الطلب المسبق" },
  purchase_limits: { en: "purchase limits", ar: "تعديل حدود الشراء" },
  "reauth.fail": { en: "reauth fail", ar: "فشل تأكيد الهوية" },
  receive: { en: "receive", ar: "استلام" },
  refund_to_store_credit: { en: "refund to store credit", ar: "استرداد إلى رصيد المتجر" },
  return_restock: { en: "return restock", ar: "إعادة المرتجع إلى المخزون" },
  schedule: { en: "schedule", ar: "جدولة" },
  send: { en: "send", ar: "إرسال" },
  set_quantity: { en: "set quantity", ar: "تحديد الكمية" },
  topup_start: { en: "topup start", ar: "بدء شحن الرصيد" },
  tracking_provider_update: { en: "tracking provider update", ar: "تعديل رابط التتبع" },
  unschedule: { en: "unschedule", ar: "إلغاء الجدولة" },
  unsuspend: { en: "unsuspend", ar: "إلغاء الإيقاف" },
  update_manual: { en: "update manual", ar: "تعديل يدوي" },
  void: { en: "void", ar: "إلغاء" },
  wallet_fallback: { en: "wallet fallback", ar: "الخصم من الرصيد" },
};

/** "order.status_change" → "Order · status changed", in the merchant's language. A code missing above is its own words. */
const readable = (action: string, locale: Locale) => {
  const [head, ...rest] = action.split(".");
  const words = (text: string) => text.replace(/_/g, " ");
  const entity = ENTITIES[head] ? textIn(ENTITIES[head], locale) : words(head).charAt(0).toUpperCase() + words(head).slice(1);
  if (!rest.length) return entity;
  const verb = VERBS[rest.join(".")];
  return `${entity} · ${verb ? textIn(verb, locale) : words(rest.join(" "))}`;
};

type T = Record<keyof (typeof STRINGS)["en"], string>;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** «النهارده», «امبارح», then the day in words — with its year only when it is not this one. */
function dayLabel(iso: string, t: T): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const now = new Date();
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (daysAgo === 0) return t.today;
  if (daysAgo === 1) return t.yesterday;
  return dateFormat({
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(date.getFullYear() !== now.getFullYear() ? { year: "numeric" as const } : {}),
  }).format(date);
}

function timeOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormat({ hour: "2-digit", minute: "2-digit" }).format(date);
}

interface DayGroup {
  key: number;
  label: string;
  rows: ActivityLogEntry[];
}

/** The rows as they came (newest first), cut where the day changes. */
function byDay(rows: ActivityLogEntry[], t: T): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const row of rows) {
    const key = startOfDay(new Date(row.createdAt));
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, label: dayLabel(row.createdAt, t), rows: [row] });
  }
  return groups;
}

/** A link or a button of a row: a quiet pill, 44px under a finger. */
const ROW_ACTION =
  "inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[13px] font-medium text-primary transition-[background-color,scale] duration-[var(--dur-fade)] ease-[var(--ease-out)] hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 pointer-fine:min-h-8";

/** A day of the timeline while the first page loads: its name, then rows in the rows' own shape. */
function TimelineSkeleton() {
  return (
    <div aria-hidden>
      <SkeletonBar className="mx-1 mb-3 h-3 w-20" />
      <ul data-slot="activity-day" className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised shadow-[var(--shadow-card)]">
        {["w-3/5", "w-2/5", "w-1/2", "w-2/3", "w-2/5", "w-1/2"].map((width, index) => (
          <li key={index} className="flex min-h-[4.25rem] items-center gap-3 px-3.5 py-3 sm:px-4">
            <SkeletonBar className="size-9 shrink-0" />
            <div className="min-w-0 flex-1">
              <SkeletonBar className={cn("h-3.5", width)} />
              <SkeletonBar className="mt-2.5 h-2.5 w-16" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ActivityRow({ row, what, open, onToggle, t }: { row: ActivityLogEntry; what: string; open: boolean; onToggle: () => void; t: T }) {
  const hasDetails = row.before !== null || row.after !== null;
  const record = row.entityId && !REMOVED.test(row.action) ? RECORDS.get(row.entityType) : undefined;
  const who = row.actor ? row.actor.fullName || row.actor.email : t.system;
  const panelId = `activity-${row.id}`;
  // The sentence is one string for a screen reader; on screen the two halves are weighted differently.
  const [beforeWho, betweenWhoAndWhat = "", afterWhat = ""] = t.sentence.split(/\{who\}|\{what\}/);

  return (
    <li className="px-3.5 py-3 sm:px-4 md:py-2.5">
      <div className={cn("flex gap-3", open ? "items-start" : "items-start md:items-center")}>
        <span
          data-slot="activity-avatar"
          aria-hidden
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-paper-sunken text-sm font-semibold text-ink-soft"
        >
          {row.actor ? who.trim().charAt(0).toUpperCase() : <IconRobot className="size-[1.125rem]" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="md:flex md:items-center md:gap-4">
          <p className="min-w-0 flex-1 text-sm leading-6 break-words text-ink">
            {beforeWho}
            <bdi className="font-semibold">{who}</bdi>
            <span className="text-ink-soft">{betweenWhoAndWhat}</span>
            {what}
            {afterWhat}
          </p>
          <div className="flex shrink-0 flex-wrap items-center gap-x-1 text-xs leading-5 text-ink-soft">
            <time dateTime={row.createdAt} title={formatDateTime(row.createdAt)} className="me-1.5 tabular-nums md:order-last md:ms-2 md:me-0 md:w-16 md:text-end">
              <bdi>{timeOf(row.createdAt)}</bdi>
            </time>
            {/* The address is for an audit at a desk; on a phone it only crowds the line. */}
            {row.ipAddress && (
              <span className="me-1.5 hidden lg:inline">
                {t.from} <bdi dir="ltr" className="tabular-nums">{row.ipAddress}</bdi>
              </span>
            )}
            {record && (
              <ViewLink to={`${record.path}/${row.entityId}`} className={ROW_ACTION}>
                {t[record.label]}
                <IconArrowLeft className="size-3.5 shrink-0 rotate-180 rtl:rotate-0" aria-hidden />
              </ViewLink>
            )}
            {hasDetails && (
              <button
                type="button"
                className={ROW_ACTION}
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={fmt(t.detailsOf, { what })}
                onClick={onToggle}
              >
                {open ? t.hideDetails : t.details}
                <IconCaretDown
                  className={cn(
                    "size-3.5 shrink-0 transition-[rotate] duration-[var(--dur-fade)] ease-[var(--ease-out)] motion-reduce:transition-none",
                    open && "rotate-180"
                  )}
                  aria-hidden
                />
              </button>
            )}
          </div>
          </div>
          {open && (
            <div id={panelId} className="mt-2 grid gap-2 sm:grid-cols-2">
              {(
                [
                  [t.before, row.before],
                  [t.after, row.after],
                ] as const
              ).map(([label, value]) =>
                value === null || value === undefined ? null : (
                  <div key={label} className="min-w-0">
                    <p className="text-xs font-medium text-ink-soft">{label}</p>
                    <pre
                      dir="ltr"
                      tabIndex={0}
                      data-slot="activity-diff"
                      className="mt-1 max-h-56 overflow-auto rounded-[0.875rem] bg-paper-sunken p-3 text-start font-mono text-xs leading-5 text-ink focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      {JSON.stringify(value, null, 2)}
                    </pre>
                  </div>
                )
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export function ActivityLogPage() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const labels = t as Record<string, string>;
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [area, setArea] = useState("");
  const [person, setPerson] = useState("");
  const [period, setPeriod] = useState<ListPeriod>("any");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rows, setRows] = useState<ActivityLogEntry[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const members = useAsync(() => apiClient.listWorkspaceMembers(workspaceId).catch(() => []), [workspaceId]);
  const query = { action: area || undefined, actorUserId: person || undefined, ...windowOf(period), limit: PAGE };

  const first = useAsync(async () => {
    const page = await activityLogList(apiClient, workspaceId, query);
    setRows(page.logs);
    setCursor(page.nextCursor);
    return page;
  }, [workspaceId, area, person, period]);

  async function loadMore() {
    if (!cursor) return;
    setMore(true);
    try {
      const page = await activityLogList(apiClient, workspaceId, { ...query, before: cursor });
      setRows((prev) => [...prev, ...page.logs]);
      setCursor(page.nextCursor);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setMore(false);
    }
  }

  const people = (members.data ?? []).filter((m) => m.user);
  const personName = (id: string) => {
    const user = people.find((member) => member.user?.id === id)?.user;
    return user ? user.fullName || user.email : id;
  };
  const days = useMemo(() => byDay(rows, t), [rows, t]);

  const areaOptions = AREAS.map((key) => ({ value: key, label: labels[`area.${key}`] ?? key }));
  const personOptions = people.map((member) => ({ value: member.user?.id ?? "", label: member.user?.fullName || member.user?.email || "" }));

  // The period shows on its own button; the badge on Filters counts what only the sheet shows.
  const sheetOnly = (area ? 1 : 0) + (person ? 1 : 0);
  const filterCount = sheetOnly + (period !== "any" ? 1 : 0);
  const resetFilters = () => {
    setArea("");
    setPerson("");
    setPeriod("any");
  };
  const activeChips: ActiveFilterChip[] = [
    ...(area ? [{ id: "area", label: fmt(t.areaChip, { name: labels[`area.${area}`] ?? area }), onRemove: () => setArea("") }] : []),
    ...(person ? [{ id: "person", label: fmt(t.personChip, { name: personName(person) }), onRemove: () => setPerson("") }] : []),
  ];

  return (
    <div className="max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        actions={<ListToolbar filters={{ count: sheetOnly, onOpen: () => setFiltersOpen(true) }} />}
      />

      <div className="flex flex-col gap-3">
        <ListPeriodPicker label={t.period} value={period} onChange={setPeriod} />
        <ActiveFilters
          chips={activeChips}
          onClearAll={() => {
            setArea("");
            setPerson("");
          }}
        />

        <DataState
          loading={first.loading}
          error={first.error}
          onRetry={() => void first.refresh()}
          skeleton={<TimelineSkeleton />}
        >
          {rows.length === 0 ? (
            filterCount > 0 ? (
              <EmptyState
                icon={<IconFilter aria-hidden />}
                title={t.noMatchTitle}
                description={t.noMatchBody}
                action={
                  <Button variant="outline" className="rounded-full px-5" onClick={resetFilters}>
                    {t.clearFilters}
                  </Button>
                }
              />
            ) : (
              <EmptyState icon={<IconActivity aria-hidden />} title={t.emptyTitle} description={t.emptyBody} />
            )
          ) : (
            <>
              <div className="flex flex-col gap-5">
                {days.map((day) => (
                  <section key={day.key} aria-label={day.label}>
                    <h2 className="mb-2 px-1 text-[13px] leading-5 font-semibold text-ink-soft">{day.label}</h2>
                    <ul
                      data-slot="activity-day"
                      className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper-raised shadow-[var(--shadow-card)]"
                    >
                      {day.rows.map((row) => (
                        <ActivityRow
                          key={row.id}
                          row={row}
                          what={readable(row.action, locale)}
                          open={open === row.id}
                          onToggle={() => setOpen(open === row.id ? null : row.id)}
                          t={t}
                        />
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
              <LoadMore hasMore={Boolean(cursor)} loading={more} onClick={loadMore} />
            </>
          )}
        </DataState>
      </div>

      <FilterSheet
        open={filtersOpen}
        onOpenChange={setFiltersOpen}
        activeCount={filterCount}
        onReset={resetFilters}
        applyLabel={first.loading || cursor ? t.applyMore : pluralOf(t, "apply", rows.length)}
      >
        <FilterGroup label={t.period}>
          <ListPeriodPicker inline label={t.period} value={period} onChange={setPeriod} />
        </FilterGroup>
        <FilterGroup label={t.area}>
          <FilterChoice label={t.area} options={areaOptions} value={area || null} onChange={(value) => setArea(value ?? "")} allowClear />
        </FilterGroup>
        {personOptions.length > 0 && (
          <FilterGroup label={t.person}>
            <FilterChoice label={t.person} options={personOptions} value={person || null} onChange={(value) => setPerson(value ?? "")} allowClear />
          </FilterGroup>
        )}
      </FilterSheet>
    </div>
  );
}
