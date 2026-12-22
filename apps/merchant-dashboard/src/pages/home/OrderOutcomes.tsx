import type { OrderPipeline, OrderStage } from "@store-builder/api-client";
import { Card, cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { formatPercentValue } from "@/lib/format";
import { useOrderLabels } from "@/pages/orders/orderLabels";
import { OPEN_STAGES, OUTCOMES, outOfHundred, outcomesOf, type Outcome } from "./outcomes";

const STRINGS = {
  en: {
    delivered: "Delivered",
    returned: "Returned",
    cancelled: "Cancelled",
    open: "Still open, this period",
    openNow: "All open right now",
    openNowHint: "Every order still being worked on, whenever it came in.",
    hundred: "Of every 100 orders",
    hundredHint: "Where this period's orders ended up.",
    outOf: "{n} of 100",
    none: "No orders in this period yet.",
  },
  ar: {
    delivered: "تم التسليم",
    returned: "مرتجع",
    cancelled: "ملغي",
    open: "مفتوح من طلبات الفترة",
    openNow: "كل المفتوح الآن",
    openNowHint: "كل طلب ما زال قيد العمل، أيًا كان تاريخه.",
    hundred: "كل 100 طلب، أين ذهبت؟",
    hundredHint: "ما انتهت إليه طلبات هذه الفترة.",
    outOf: "{n} من 100",
    none: "لا توجد طلبات في هذه الفترة بعد.",
  },
} satisfies Messages;

/** One colour for an outcome wherever it is drawn; the word is always beside it. */
const FILL: Record<Outcome, string> = {
  delivered: "bg-success",
  returned: "bg-danger",
  cancelled: "bg-line-strong",
  open: "bg-primary",
};

/** The orders behind a number, in the list's own filters. */
function linkTo(stage: OrderStage, filters: Record<string, string>): string {
  const chosen = Object.entries(filters).filter(([, value]) => value);
  return `/orders?${new URLSearchParams([["stage", stage], ...chosen])}`;
}

const TILE =
  "flex h-full min-w-0 flex-col rounded-xl border border-line bg-paper-raised px-3.5 py-3 transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none";

/** How this period's orders ended, one tile each: the count, and its share of all of them. */
export function OutcomeTiles({ pipeline, days }: { pipeline: OrderPipeline; days: { from: string; to: string; funnelId: string } }) {
  const t = useT(STRINGS);
  const counts = outcomesOf(pipeline);
  const total = OUTCOMES.reduce((sum, key) => sum + counts[key], 0);
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {OUTCOMES.map((key) => {
        const body = (
          <>
            <span className="flex items-center gap-1.5 text-[13px] leading-5 font-medium text-ink-soft">
              <span aria-hidden className={cn("size-2 shrink-0 rounded-full", FILL[key])} />
              {t[key]}
            </span>
            <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <bdi className="text-xl leading-7 font-semibold text-ink tabular-nums">{formatCount(counts[key])}</bdi>
              <bdi className="text-xs text-ink-soft tabular-nums">{total > 0 ? formatPercentValue(counts[key] / total) : "—"}</bdi>
            </span>
          </>
        );
        return (
          <li key={key}>
            {/* "Still open" is several stages: no one list to open. */}
            {key === "open" ? <div className={cn(TILE, "hover:border-line")}>{body}</div> : <ViewLink to={linkTo(key, days)} className={TILE}>{body}</ViewLink>}
          </li>
        );
      })}
    </ul>
  );
}

/** The orders on the way right now, by stage. A parcel that failed to arrive is drawn as the trouble it is. */
export function OpenNow({ pipeline, funnelId = "" }: { pipeline: OrderPipeline; funnelId?: string }) {
  const t = useT(STRINGS);
  const labels = useOrderLabels();
  const stages = OPEN_STAGES.filter((stage) => (pipeline.stages[stage] ?? 0) > 0);
  if (stages.length === 0) return null;
  return (
    <div>
      <h2 className="flex items-baseline gap-2 text-sm font-semibold text-ink" title={t.openNowHint}>
        {t.openNow}
        <bdi className="text-ink-soft tabular-nums">{formatCount(stages.reduce((sum, stage) => sum + pipeline.stages[stage], 0))}</bdi>
      </h2>
      <ul className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))]">
        {stages.map((stage) => {
          const late = stage === "delivery_failed";
          return (
            <li key={stage}>
              <ViewLink to={linkTo(stage, { funnelId })} className={cn(TILE, late && "border-danger/40 bg-danger-soft")}>
                <span className={cn("text-xl leading-7 font-semibold tabular-nums", late ? "text-danger" : "text-ink")}>
                  <bdi>{formatCount(pipeline.stages[stage])}</bdi>
                </span>
                <span className={cn("truncate text-[13px] leading-5", late ? "text-danger" : "text-ink-soft")}>{labels.stage(stage)}</span>
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** «Of every 100 orders»: one bar in four parts, whole numbers that add up to exactly a hundred. */
export function OutOfHundred({ pipeline }: { pipeline: OrderPipeline }) {
  const t = useT(STRINGS);
  const counts = outcomesOf(pipeline);
  const shares = outOfHundred(OUTCOMES.map((key) => counts[key]));
  const parts = OUTCOMES.map((key, index) => ({ key, share: shares[index] }));
  const empty = shares.every((share) => share === 0);
  return (
    <Card className="gap-0 p-5" data-slot="out-of-hundred">
      <h2 className="text-base font-semibold text-ink">{t.hundred}</h2>
      <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">{empty ? t.none : t.hundredHint}</p>
      {!empty && (
        <>
          <div aria-hidden className="mt-4 flex h-9 gap-0.5 overflow-hidden rounded-lg">
            {parts
              .filter(({ share }) => share > 0)
              .map(({ key, share }) => (
                <span key={key} title={`${t[key]}: ${fmt(t.outOf, { n: formatCount(share) })}`} className={FILL[key]} style={{ flexGrow: share, flexBasis: 0 }} />
              ))}
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {parts.map(({ key, share }) => (
              <div key={key} className="flex items-baseline gap-2 text-[13px] leading-5">
                <span aria-hidden className={cn("size-2.5 self-center rounded-[3px]", FILL[key])} />
                <dt className="text-ink-soft">{t[key]}</dt>
                <dd className="font-semibold text-ink tabular-nums">
                  <bdi>{formatCount(share)}</bdi>
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </Card>
  );
}
