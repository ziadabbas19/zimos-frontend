import { Card, cn } from "@store-builder/ui";
import { IconCaretRight, IconChat, IconCheck, IconConfirm, IconCourier, IconReviews, type Icon } from "@/components/icons";
import "@/components/board/board.css";
import { IconTile, type TileTone } from "@/components/IconTile";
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

const TILES: { work: Work; to: string; icon: Icon; tone: TileTone }[] = [
  { work: "toConfirm", to: "/confirmation-queue", icon: IconConfirm, tone: "amber" },
  { work: "toShip", to: "/orders?stage=ready_to_ship", icon: IconCourier, tone: "teal" },
  { work: "unread", to: "/inbox", icon: IconChat, tone: "violet" },
  { work: "reviews", to: "/reviews", icon: IconReviews, tone: "orange" },
];

/**
 * The work waiting in the store, before any number about it: calls due,
 * parcels to book, messages, reviews. The same counts as the side menu's
 * badges (lib/workCounts.ts), so a queue this role may not read has no tile.
 * The one band of solid brand on the page, its queues white on it. Calls due
 * cost an order by waiting: that tile takes the accent.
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
    <Card role="region" aria-labelledby="home-needs-you" data-slot="needs-you" className={cn("needs-you gap-3 overflow-hidden rounded-[1.25rem] p-4 ring-0 max-sm:p-3", className)}>
      <h2 id="home-needs-you" className="px-0.5 text-base font-semibold text-white">
        {t.title}
      </h2>
      <ul className="grid grid-cols-2 gap-2.5 max-sm:gap-2 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        {tiles.map(({ work, to, icon: Glyph, tone, count }) => {
          const waiting = count > 0;
          const hot = waiting && work === "toConfirm";
          return (
            <li key={work} className="max-lg:last:odd:col-span-2">
              <ViewLink
                to={to}
                data-hot={hot ? "" : undefined}
                className={cn(
                  "group flex h-full items-center gap-3 rounded-[0.875rem] px-3.5 py-3 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none max-sm:gap-2.5 max-sm:px-2.5",
                  hot ? "bg-accent-soft" : "bg-paper-raised"
                )}
              >
                <IconTile tone={tone} className={cn("size-10", !waiting && "opacity-60")}>
                  <Glyph strokeWidth={1.75} />
                </IconTile>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-2xl leading-8 font-semibold tabular-nums", waiting ? "text-ink" : "text-ink-soft")}>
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
