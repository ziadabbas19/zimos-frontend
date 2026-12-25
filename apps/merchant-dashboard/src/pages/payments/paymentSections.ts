import type { SettingsTone } from "@/components/settings";
import { IconCard, IconChecklist, IconWallet, type IconComponent } from "@/components/icons";
import type { Messages } from "@/i18n/LocaleContext";
import { APPS_ENABLED } from "@/lib/features";

/**
 * Role keys that manage payments: the backend gates every /payments call on
 * workspace.manage, which only the owner ("*") and the workspace manager hold
 * among the system roles. A custom role reads as view-only here, and a 403
 * flips the page to view-only.
 */
export const PAYMENT_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager"]);

/**
 * The sections of Payments (/payments?tab=<id>): what the page lists and what
 * the dashboard's search finds (lib/search/siteIndex.ts) — one list for both.
 */
export const PAYMENT_SECTION_STRINGS = {
  en: {
    gatewaysTitle: "Gateways",
    secManual: "InstaPay and wallets",
    secManualHint: "Shoppers pay you directly by InstaPay or a mobile wallet, then send the number they paid from and a screenshot. You approve the payment on the order before it can be confirmed for shipping.",
    secGatewaysHint: "The payment gateways connected to this store, and their keys.",
    secMethodsHint: "Choose which methods shoppers see and in what order. One gateway per method: turning one on turns the other gateway's same method off. At least one must stay on.",
    methodListTitle: "Checkout methods",
  },
  ar: {
    gatewaysTitle: "البوابات",
    secManual: "إنستاباي والمحافظ",
    secManualHint: "يدفع العميل لك مباشرة عبر إنستاباي أو محفظة إلكترونية، ثم يرسل الرقم الذي دفع منه وصورة للتحويل. توافق على الدفع من صفحة الطلب قبل أن يمكن تأكيده للشحن.",
    secGatewaysHint: "بوابات الدفع المربوطة بهذا المتجر ومفاتيحها.",
    secMethodsHint: "اختر الطرق التي يراها العملاء وترتيبها. بوابة واحدة لكل طريقة: تفعيل طريقة من بوابة يوقف الطريقة نفسها من البوابة الأخرى. يجب أن تبقى طريقة واحدة على الأقل مفعّلة.",
    methodListTitle: "طرق الدفع في صفحة الدفع",
  },
} satisfies Messages;

type PaymentText = keyof (typeof PAYMENT_SECTION_STRINGS)["en"];

export const PAYMENT_SECTIONS: ReadonlyArray<{
  id: "manual" | "gateways" | "methods";
  label: PaymentText;
  hint: PaymentText;
  icon: IconComponent;
  tone: SettingsTone;
  /** What the search also finds the section by, in both languages. */
  keywords: readonly string[];
}> = [
  { id: "manual", label: "secManual", hint: "secManualHint", icon: IconWallet, tone: "green", keywords: ["instapay", "wallet", "vodafone cash", "manual payment", "transfer", "إنستاباي", "محفظة", "فودافون كاش", "تحويل"] },
  { id: "gateways", label: "gatewaysTitle", hint: "secGatewaysHint", icon: IconCard, tone: "blue", keywords: ["gateway", "fawaterak", "paymob", "card", "online payment", "بوابة الدفع", "فواتيرك", "كارت", "دفع إلكتروني"] },
  { id: "methods", label: "methodListTitle", hint: "secMethodsHint", icon: IconChecklist, tone: "purple", keywords: ["cash on delivery", "cod", "payment methods", "checkout", "الدفع عند الاستلام", "طرق الدفع", "صفحة الدفع"] },
];

/** The sections on the page: InstaPay, the wallets and the gateways are apps while the library is on (lib/features), and set up there. */
export const SHOWN_PAYMENT_SECTIONS = PAYMENT_SECTIONS.filter((section) => !APPS_ENABLED || section.id === "methods");
