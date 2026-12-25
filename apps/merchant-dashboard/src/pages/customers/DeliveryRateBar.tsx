import { cn } from "@store-builder/ui";
import type { Contact } from "@store-builder/api-client";
import { useT, fmt } from "@/i18n/LocaleContext";
import { CONTACT_STRINGS, deliveryRateTone } from "./contactStrings";

const FILL = { success: "bg-ink-soft/45", warning: "bg-accent", danger: "bg-danger" } as const;

/**
 * How many of the contact's parcels were actually received. Shown only once a
 * parcel has reached an end (delivered, returned or failed) — a new buyer has
 * no rate, not a rate of zero. `quiet`, in a table, where the sentence on
 * every new buyer's row would drown the rates: a dash, the sentence its title.
 */
export function DeliveryRateBar({
  contact,
  quiet = false,
  className,
}: {
  contact: Pick<Contact, "deliveryRate" | "deliveredCount" | "closedCount">;
  quiet?: boolean;
  className?: string;
}) {
  const t = useT(CONTACT_STRINGS);
  if (contact.deliveryRate === null) {
    return quiet ? (
      <span className={cn("text-sm text-ink-soft", className)} title={t.deliveryRateNone}>
        —<span className="sr-only">{t.deliveryRateNone}</span>
      </span>
    ) : (
      <span className={cn("text-xs text-ink-soft", className)}>{t.deliveryRateNone}</span>
    );
  }
  const rate = contact.deliveryRate;
  const title = fmt(t.deliveryRateOf, { delivered: contact.deliveredCount, closed: contact.closedCount });
  return (
    <div className={cn("flex min-w-24 items-center gap-2", className)} title={title}>
      <div
        role="meter"
        aria-label={t.deliveryRate}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rate}
        aria-valuetext={title}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
      >
        <div className={cn("h-full rounded-full", FILL[deliveryRateTone(rate)])} style={{ width: `${rate}%` }} />
      </div>
      <span className="tabular-nums text-xs font-medium text-ink">{rate}%</span>
    </div>
  );
}
