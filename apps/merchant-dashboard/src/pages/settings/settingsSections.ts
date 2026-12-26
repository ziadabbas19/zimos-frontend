import type { SettingsTone } from "@/components/settings";
import {
  IconAccount,
  IconBell,
  IconClock,
  IconEmail,
  IconHoliday,
  IconKey,
  IconStore,
  IconTeam,
  IconTheme,
  IconWhatsApp,
  type IconComponent,
} from "@/components/icons";
import type { Messages } from "@/i18n/LocaleContext";
import { SETUP_AT } from "@/lib/appPages";
import { APPS_ENABLED, HOLIDAY_MODE_ENABLED, MCP_ENABLED } from "@/lib/features";

/**
 * The sections of Settings (/settings?tab=<id>): what the page lists and what
 * the dashboard's search finds (lib/search/siteIndex.ts) — one list for both,
 * so a new section is found as soon as it is here.
 */
export const SETTINGS_SECTION_STRINGS = {
  en: {
    // The headings of the list.
    g_store: "The store",
    g_orders: "Orders",
    g_messages: "Messages",
    g_team: "Team",
    g_account: "My account",
    g_developers: "For developers",
    // Each section: its name in the list, and one line of what it is for.
    s_identity: "Store identity",
    d_identity: "Name, logo, tagline, colours and fonts",
    s_account_settings: "Time zone and invoices",
    d_account_settings: "The store's clock, the contact email and the business on invoices",
    s_holiday: "Holiday mode",
    d_holiday: "Pause orders, or take them and ship later",
    s_whatsapp: "WhatsApp",
    d_whatsapp: "The message that confirms an order, and your WhatsApp Business number for the inbox and automations",
    s_order_emails: "Order emails",
    d_order_emails: "The emails customers get, and who they are from",
    s_members: "Members and invites",
    d_members: "Who can sign in to this store, and inviting more",
    s_profile: "Profile and security",
    d_profile: "Your name, email and phone, your password and signed-in devices",
    s_appearance: "Language and look",
    d_appearance: "Language, light or dark, glass",
    s_notifications: "Notifications",
    d_notifications: "What you are told about, and where",
    s_developers: "API keys and webhooks",
    // With MCP on, the AI assistants live here too: the row says so, or no one looks for Claude under "API keys".
    d_developers: MCP_ENABLED ? "Connect Claude, ChatGPT or another system to this store" : "Connect other systems to this store",
  },
  ar: {
    g_store: "المتجر",
    g_orders: "الطلبات",
    g_messages: "الرسائل",
    g_team: "الفريق",
    g_account: "حسابي",
    g_developers: "للمطوّرين",
    s_identity: "هوية المتجر",
    d_identity: "الاسم والشعار وجملة التعريف والألوان والخطوط",
    s_account_settings: "التوقيت والفواتير",
    d_account_settings: "توقيت المتجر وبريد التواصل وبيانات النشاط على الفواتير",
    s_holiday: "وضع الإجازة",
    d_holiday: "أوقف الطلبات، أو اقبلها واشحنها لاحقًا",
    s_whatsapp: "واتساب",
    d_whatsapp: "رسالة تأكيد الطلب، ورقم واتساب للأعمال للرسائل والأتمتة",
    s_order_emails: "بريد الطلبات",
    d_order_emails: "الرسائل التي تصل العميل، وباسم مَن تُرسل",
    s_members: "الأعضاء والدعوات",
    d_members: "مَن يستطيع دخول هذا المتجر، ودعوة آخرين",
    s_profile: "الحساب والأمان",
    d_profile: "اسمك وبريدك وهاتفك، وكلمة المرور والأجهزة المسجَّل دخولها",
    s_appearance: "اللغة والشكل",
    d_appearance: "اللغة، فاتح أو داكن، الزجاج",
    s_notifications: "الإشعارات",
    d_notifications: "ما الذي يصلك، وأين",
    // "(webhooks)" cut the row short in the menu; the search still finds the word (words below).
    s_developers: "مفاتيح API وروابط الربط",
    d_developers: MCP_ENABLED ? "اربط Claude أو ChatGPT أو نظامًا آخر بهذا المتجر" : "اربط أنظمة أخرى بهذا المتجر",
  },
} satisfies Messages;

/**
 * Every section of the page, in the order of the list. The id is what `?tab=`
 * carries. `key` is the id as it is spelled in the string keys (s_<key>,
 * d_<key>), `group` the heading it sits under, `words` what the search also
 * finds it by. `when` reads the build switch the section needs (read on each
 * call, as the page always did).
 */
export const SETTINGS_SECTIONS = [
  { id: "identity", key: "identity", group: "store", icon: IconStore, tone: "blue", words: ["store identity", "store profile", "name", "logo", "tagline", "colours", "colors", "brand", "fonts", "typeface", "typography", "هوية", "الاسم", "الشعار", "اللوجو", "ألوان", "خط", "خطوط"] },
  { id: "account-settings", key: "account_settings", group: "store", icon: IconClock, tone: "gray", words: ["account settings", "time zone", "timezone", "invoice", "legal", "contact email", "country", "التوقيت", "فاتورة", "الفواتير", "البلد", "العملة", "currency", "exchange rate", "سعر الصرف"] },
  { id: "holiday", key: "holiday", group: "orders", icon: IconHoliday, tone: "orange", words: ["holiday", "vacation", "pause", "away", "إجازة", "أجازة", "إيقاف"], when: () => HOLIDAY_MODE_ENABLED },
  { id: "whatsapp", key: "whatsapp", group: "messages", icon: IconWhatsApp, tone: "green", words: ["whatsapp", "cloud api", "meta", "connect", "message", "template", "confirmation", "واتساب", "ربط", "ميتا", "رسالة", "تأكيد", "قالب"], when: () => !APPS_ENABLED },
  { id: "order-emails", key: "order_emails", group: "messages", icon: IconEmail, tone: "blue", words: ["emails", "sender", "reply-to", "إيميل", "إيميلات", "بريد", "المرسل"], when: () => !APPS_ENABLED },
  { id: "members", key: "members", group: "team", icon: IconTeam, tone: "blue", words: ["team", "members", "invite", "roles", "الفريق", "أعضاء", "دعوة", "دور", "صلاحيات"] },
  { id: "profile", key: "profile", group: "account", icon: IconAccount, tone: "blue", words: ["profile", "account", "name", "username", "email", "phone", "اسمي", "اسم المستخدم", "البريد", "الهاتف", "حسابي", "security", "two-step", "2fa", "password", "sign out", "devices", "الأمان", "خطوتين", "كلمة المرور", "الأجهزة", "الجلسات"] },
  { id: "appearance", key: "appearance", group: "account", icon: IconTheme, tone: "purple", words: ["language", "theme", "dark", "light", "black", "oled", "tone", "glass", "glow", "appearance", "look", "اللغة", "عربي", "إنجليزي", "داكن", "غامق", "فاتح", "أسود", "درجة", "زجاج", "توهج", "المظهر", "الشكل"] },
  { id: "notifications", key: "notifications", group: "account", icon: IconBell, tone: "red", words: ["notifications", "sound", "summary reports", "email", "إشعارات", "تنبيهات", "صوت", "تقارير"] },
  { id: "developers", key: "developers", group: "developers", icon: IconKey, tone: "gray", words: ["api", "api keys", "webhooks", "developers", "مفاتيح", "ويب هوك", "المطورين", ...(MCP_ENABLED ? ["claude", "chatgpt", "mcp", "ai assistant", "connector", "كلود", "شات جي بي تي", "مساعد ذكاء اصطناعي", "ربط مساعد"] : [])], when: () => !APPS_ENABLED },
] as const satisfies ReadonlyArray<{
  id: string;
  key: string;
  group: string;
  icon: IconComponent;
  tone: SettingsTone;
  words: readonly string[];
  when?: () => boolean;
}>;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];
export type SettingsSectionId = SettingsSection["id"];

/** Whether a section is listed: its switch is on. */
export function isSettingsSectionShown(section: SettingsSection): boolean {
  if ("when" in section && !section.when()) return false;
  return true;
}

/** Sections that joined another one: their links open that one, at the block that was theirs. */
export const JOINED_SECTIONS: Readonly<Record<string, { section: SettingsSectionId; anchor?: string }>> = {
  fonts: { section: "identity", anchor: "store-fonts" },
  "whatsapp-message": { section: "whatsapp" },
  security: { section: "profile", anchor: "security" },
};

/** Sections that are now on another page: their links go there. */
export const MOVED_SECTIONS: Readonly<Record<string, string>> = {
  catalog: "/store-settings/product-listing",
  "order-bump": "/store-settings/checkout-form",
  billing: "/subscription",
  // Apps while the library is on, set up there alone.
  ...(APPS_ENABLED
    ? { whatsapp: SETUP_AT.whatsapp, "whatsapp-message": SETUP_AT.whatsapp, "order-emails": "/apps/order-emails", developers: "/apps?type=connect" }
    : {}),
};
