import { IconCourier } from "@/components/icons";
import type { DeliveryOdds } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: {
    high: "High",
    mid: "Medium",
    low: "Low",
    new: "New customer",
    tip: "Delivery chance {pct}%, from this number's closed orders on every store and from before Zimos. This order is not counted.",
    tipNew: "Delivery chance {pct}%. No closed orders on this number, so it is the store's delivery rate where it goes.",
    ok: "Received {n}",
    returned: "Returned {n}",
    cancelled: "Cancelled {n}",
  },
  ar: {
    high: "عالٍ",
    mid: "متوسط",
    low: "ضعيف",
    new: "عميل جديد",
    tip: "احتمال التوصيل {pct}%، محسوب من طلبات هذا الرقم المغلقة في كل المتاجر وقبل Zimos. هذا الطلب غير محسوب.",
    tipNew: "احتمال التوصيل {pct}%. لا توجد طلبات مغلقة على هذا الرقم، فالنسبة هي نسبة توصيل المتجر في محافظته.",
    ok: "استلم {n}",
    returned: "أرجع {n}",
    cancelled: "ألغى {n}",
  },
} satisfies Messages;

// The word carries the meaning; the colour only helps.
const TONE = {
  high: { text: "text-success", box: "bg-success-soft" },
  mid: { text: "text-accent-dark", box: "bg-accent-soft" },
  low: { text: "text-danger", box: "bg-danger-soft" },
} as const;
const QUIET = { text: "text-ink-soft", box: "bg-paper-sunken" } as const;

/**
 * How likely the order is to be delivered, as the Sharks panel shows it: a
 * truck in its level's colour, the percentage, and the word under them.
 * `compact`: one line, for a phone's card. `muted` on an order already
 * closed, where it is history: grey, so the open ones stand out.
 */
export function DeliveryOddsPill({
  odds,
  muted = false,
  compact = false,
  className,
}: {
  odds: DeliveryOdds;
  muted?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const t = useT(STRINGS);
  const tip = fmt(odds.isNew ? t.tipNew : t.tip, { pct: odds.pct });
  const tone = muted ? QUIET : TONE[odds.level];
  const word = odds.isNew ? t.new : t[odds.level];
  if (compact) {
    return (
      <span
        data-level={odds.level}
        title={tip}
        className={cn("inline-flex h-6 items-center gap-1 rounded-full px-2 text-xs whitespace-nowrap", tone.box, tone.text, className)}
      >
        <IconCourier aria-hidden className="size-3.5 shrink-0" />
        <b dir="ltr" className="font-bold tabular-nums">
          {odds.pct}%
        </b>
        <span>{word}</span>
        <span className="sr-only">. {tip}</span>
      </span>
    );
  }
  return (
    <span data-level={odds.level} title={tip} className={cn("inline-flex flex-col whitespace-nowrap", muted && "text-ink-soft", className)}>
      <span className="flex items-center gap-1.5">
        <IconCourier aria-hidden className={cn("size-4 shrink-0", tone.text)} />
        <b dir="ltr" className={cn("text-sm leading-6 font-bold tabular-nums", !muted && "text-ink")}>
          {odds.pct}%
        </b>
      </span>
      <span className="text-xs leading-5 text-ink-soft">{word}</span>
      <span className="sr-only">. {tip}</span>
    </span>
  );
}

/** "Received 3 · Returned 1" under the customer: the record behind the percentage. Nothing for a new customer. */
export function DeliveryRecord({ odds, className }: { odds: DeliveryOdds; className?: string }) {
  const t = useT(STRINGS);
  if (odds.isNew) return null;
  const parts = [
    odds.ok ? fmt(t.ok, { n: odds.ok }) : null,
    odds.returned ? fmt(t.returned, { n: odds.returned }) : null,
    odds.cancelled ? fmt(t.cancelled, { n: odds.cancelled }) : null,
  ].filter(Boolean);
  return <span className={cn("text-[11px] leading-4 text-ink-soft", className)}>{parts.join(" · ")}</span>;
}
