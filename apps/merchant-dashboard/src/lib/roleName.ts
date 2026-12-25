import { textIn, type Locale } from "@/i18n/LocaleContext";

/** The six system roles by key (core/security/permissions.js); a custom role keeps its own name. */
const ROLE_LABELS = {
  en: {
    owner: "Owner",
    workspace_manager: "Store manager",
    editor: "Editor",
    order_operator: "Order operator",
    confirmation_agent: "Confirmation agent",
    accountant: "Accountant",
  },
  ar: {
    owner: "المالك",
    workspace_manager: "مدير المتجر",
    editor: "المحرر",
    order_operator: "مسؤول الطلبات",
    confirmation_agent: "موظف التأكيد",
    accountant: "المحاسب",
  },
} as const;

/** A role's name in the dashboard's language. */
export function roleName(role: { key?: string | null; name: string }, locale: Locale): string {
  return (textIn(ROLE_LABELS, locale) as Record<string, string>)[role.key ?? ""] ?? role.name;
}
