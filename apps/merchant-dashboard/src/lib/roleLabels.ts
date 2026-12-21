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

/** A system role in the viewer's language; undefined for a custom one, which has a name of its own. */
export function systemRoleLabel(key: string | null | undefined, locale: string): string | undefined {
  if (!key) return undefined;
  const labels: Record<string, string> = ROLE_LABELS[locale === "ar" ? "ar" : "en"];
  return labels[key];
}
