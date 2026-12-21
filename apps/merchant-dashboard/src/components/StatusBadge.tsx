import { cn } from "@store-builder/ui";
import { humanize } from "@/lib/format";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-paper text-ink-soft border-line",
  // Dark primary-dark reads ~3:1 on primary-soft; the lifted primary holds 4.5:1.
  info: "bg-primary-soft text-primary-dark dark:text-primary border-primary/30",
  success: "bg-success-soft text-success border-success/30",
  warning: "bg-accent-soft text-accent-dark border-accent/40",
  danger: "bg-danger-soft text-danger border-danger/30",
};

// Every order / shipment / return / product status the dashboard can render.
const STATUS_TONE: Record<string, Tone> = {
  // product
  draft: "neutral",
  active: "success",
  archived: "neutral",
  // discount (computed from status + date range, not a backend enum value)
  scheduled: "info",
  expired: "neutral",
  disabled: "neutral",
  // shipping zone / rate isActive flag
  inactive: "neutral",
  // confirmation
  pending: "warning",
  confirmed: "success",
  rejected: "danger",
  unreachable: "danger",
  postponed: "warning",
  // financial
  partially_paid: "warning",
  paid: "success",
  failed: "danger",
  refunded: "neutral",
  partially_refunded: "warning",
  // fulfillment
  unfulfilled: "warning",
  partially_fulfilled: "info",
  fulfilled: "success",
  returned: "danger",
  // shipment
  created: "neutral",
  picked_up: "info",
  in_transit: "info",
  out_for_delivery: "info",
  delivered: "success",
  cancelled: "neutral",
  // return
  requested: "warning",
  approved: "info",
  received: "success",
};

interface StatusBadgeProps {
  value: string;
  /** Override the auto-picked tone. */
  tone?: Tone;
  /** Small caption above the value, e.g. "Payment". */
  label?: string;
  /** Shown instead of the humanized value, e.g. a translated status. */
  text?: string;
  className?: string;
}

export function StatusBadge({ value, tone, label, text, className }: StatusBadgeProps) {
  const resolved = tone ?? STATUS_TONE[value] ?? "neutral";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[7px] border px-[9px] py-0.5 text-[13px] leading-5 font-semibold whitespace-nowrap max-sm:px-2 max-sm:text-xs max-sm:leading-5 before:size-1.5 before:shrink-0 before:rounded-full before:bg-current before:content-['']",
        TONE_CLASS[resolved],
        className
      )}
    >
      {label && <span className="font-normal">{label}:</span>}
      {text ?? humanize(value)}
    </span>
  );
}
