import { getActiveLocale } from "../i18n/activeLocale.ts";

const LABEL: Record<string, Record<string, string>> = {
  en: { pending: "Waiting", approved: "Approved", rejected: "Rejected" },
  ar: { pending: "قيد الانتظار", approved: "موافق عليه", rejected: "مرفوض" },
};

/** How a transfer proof's status reads in the console. */
export const proofStatusLabel = (status: string): string => LABEL[getActiveLocale()][status] ?? status;
