import type { BillingPhase } from "@store-builder/api-client";
import { getActiveLocale } from "@/i18n/activeLocale";
import type { Tone } from "@/components/StatusBadge";

/**
 * Billing constants and labels shared by the console's billing screens.
 * The annual price is always this many months of the monthly price
 * (billing/planPricing.js in the backend) — two months free.
 */
export const ANNUAL_PRICE_MONTHS = 10;

const BILLING_PHASE_LABELS: Record<BillingPhase, { label: string; tone: Tone }> = {
  ok: { label: "Paid up", tone: "success" },
  expiring: { label: "Expiring in 3 days or less", tone: "warning" },
  payment_due: { label: "Payment due", tone: "warning" },
  grace: { label: "Expired — grace day", tone: "danger" },
  restricted: { label: "Expired — restricted", tone: "danger" },
  draft: { label: "Draft — not subscribed", tone: "info" },
};

const BILLING_PHASE_AR: Record<BillingPhase, string> = {
  ok: "مدفوع",
  expiring: "ينتهي خلال 3 أيام أو أقل",
  payment_due: "الدفع مستحق",
  grace: "انتهى: يوم السماح",
  restricted: "انتهى: مقيّد",
  draft: "مسودة، بلا اشتراك",
};

/** A store's billing phase: how it reads and the badge's tone. One the console doesn't know shows as it came. */
export function billingPhase(phase: string): { label: string; tone: Tone } {
  if (!(phase in BILLING_PHASE_LABELS)) return { label: phase, tone: "neutral" };
  const { label, tone } = BILLING_PHASE_LABELS[phase as BillingPhase];
  return { label: getActiveLocale() === "ar" ? BILLING_PHASE_AR[phase as BillingPhase] : label, tone };
}
