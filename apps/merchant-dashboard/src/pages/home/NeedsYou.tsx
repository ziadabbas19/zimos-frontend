import { Card, cn } from "@store-builder/ui";
import { IconCaretRight, IconChat, IconCheck, IconConfirm, IconCourier, IconReviews, type Icon } from "@/components/icons";
import "@/components/board/board.css";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { useKnownWorkCounts, type WorkCounts } from "@/lib/workCounts";

const STRINGS = {
  en: {
    title: "Needs you now",
    toConfirm: "Orders to confirm",
    toShip: "Orders to ship",
    unread: "Unread messages",
    reviews: "Reviews to approve",
    allClear: "No orders are waiting for you.",
  },
  ar: {
    title: "بانتظارك الآن",
    toConfirm: "طلبات للتأكيد",
    toShip: "طلبات للشحن",
    unread: "رسائل غير مقروءة",
    reviews: "تقييمات للموافقة",
    allClear: "لا توجد طلبات بانتظارك.",
  },
} satisfies Messages;

type Work = keyof WorkCounts;

const TILES: { work: Work; to: string; icon: Icon }[] = [
  { work: "toConfirm", to: "/confirmation-queue", icon: IconConfirm },
  { work: "toShip", to: "/orders?stage=ready_to_ship", icon: IconCourier },
  { work: "unread", to: "/inbox", icon: IconChat },
  { work: "reviews", to: "/reviews", icon: IconReviews },
];

/**
 * The work waiting in the store, before any number about it: calls due,
 * parcels to book, messages, reviews. The same counts as the side menu's
 * badges (lib/workCounts.ts), so a queue this role may not read has no tile.
 * Calls due are the one that costs an order by waiting: that tile takes the accent.
 */
export function NeedsYou({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const { currentWorkspace } = useWorkspace();
  const counts = useKnownWorkCounts(currentWorkspace?.id);
  const tiles = TILES.flatMap((tile) => {
    const count = counts[tile.work];
    return count === null ? [] : [{ ...tile, count }];
  });
  if (tiles.length === 0) return null;
  // A row of zeros says less than a sentence. It speaks of orders alone: the inbox and the reviews may be closed to this plan or role.
  if (counts.toConfirm === 0 && counts.toShip === 0 && tiles.every(({ count }) => count === 0)) {
    return (
      <Card data-slot="needs-you" className={cn("flex-row items-center gap-2.5 px-4 py-3 text-sm font-medium text-ink", className)}>
        <IconCheck className="size-5 shrink-0 text-success" aria-hidden />
        {t.allClear}
      </Card>
    );
  }

  return (
    <Card role="region" aria-labelledby="home-needs-you" data-slot="needs-you" className={cn("board-card gap-0 overflow-hidden p-0", className)}>
      <h2 id="home-needs-you" className="border-b border-line px-4 py-3 text-[15px] leading-6 font-bold text-ink">
        {t.title}
      </h2>
      {/* Hairlines between the queues: each cell draws the one after it and under it, and the outer ones fall outside the card. */}
      <ul className="-me-px -mb-px grid grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        {tiles.map(({ work, to, icon: Glyph, count }) => {
          const waiting = count > 0;
          const hot = waiting && work === "toConfirm";
          return (
            <li key={work} className="border-e border-b border-line max-lg:last:odd:col-span-2">
              <ViewLink
                to={to}
                data-hot={hot ? "" : undefined}
                className="group flex h-full items-center gap-3 px-4 py-3.5 transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none max-sm:gap-2.5 max-sm:px-3"
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-lg",
                    hot ? "bg-accent-soft text-accent-dark dark:text-accent" : waiting ? "bg-primary-soft text-primary" : "border border-line text-ink-soft"
                  )}
                >
                  <Glyph strokeWidth={1.75} className="size-[18px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-xl leading-7 font-semibold tabular-nums", waiting ? "text-ink" : "text-ink-soft")}>
                    <bdi>{formatCount(count)}</bdi>
                  </span>
                  <span className="block text-[13px] leading-5 text-ink-soft">{t[work]}</span>
                </span>
                <IconCaretRight aria-hidden className="size-4 shrink-0 text-ink-soft opacity-0 transition-opacity group-hover:opacity-100 motion-reduce:transition-none max-sm:hidden rtl:rotate-180" />
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
