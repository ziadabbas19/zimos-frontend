import type { SupportTicketPriority, SupportTicketStatus } from "@store-builder/api-client";
import { getActiveLocale } from "../i18n/activeLocale.ts";

/** Queue wording: whose move it is, rather than the raw status. */
const STATUS: Record<"en" | "ar", Record<SupportTicketStatus, string>> = {
  en: { open: "Waiting on us", pending: "Waiting on merchant", resolved: "Resolved", closed: "Closed" },
  ar: { open: "بانتظار ردنا", pending: "بانتظار التاجر", resolved: "تم حلها", closed: "مغلقة" },
};
export const TICKET_STATUSES = Object.keys(STATUS.en) as SupportTicketStatus[];
export const ticketStatusLabel = (status: SupportTicketStatus) => STATUS[getActiveLocale()][status];

const PRIORITY: Record<"en" | "ar", Record<SupportTicketPriority, string>> = {
  en: { low: "Low", normal: "Normal", high: "High", urgent: "Urgent" },
  ar: { low: "منخفضة", normal: "عادية", high: "عالية", urgent: "عاجلة" },
};
export const TICKET_PRIORITIES = Object.keys(PRIORITY.en) as SupportTicketPriority[];
export const ticketPriorityLabel = (priority: SupportTicketPriority) => PRIORITY[getActiveLocale()][priority];

/**
 * The badge a ticket wears beside its subject when it needs to be seen first
 * — high (how a store with priority support opens its tickets) or urgent;
 * null for the rest. The queue is already sorted the same way by the server.
 */
export function priorityBadge(priority: SupportTicketPriority): { label: string; tone: "warning" | "danger" } | null {
  if (priority === "urgent") return { label: ticketPriorityLabel("urgent"), tone: "danger" };
  if (priority === "high") return { label: getActiveLocale() === "ar" ? "أولوية عالية" : "High priority", tone: "warning" };
  return null;
}
