import { Card, cn } from "@store-builder/ui";
import { IconChat, IconCheck, IconConfirm, IconCourier, IconReviews, type Icon } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { useKnownWorkCounts, type WorkCounts } from "@/lib/workCounts";

const STRINGS = {
  en: {
    title: "Needs you now",
    toConfirm: "Orders to confirm",
    toConfirmHint: "Waiting for a call",
    toShip: "Orders to ship",
    toShipHint: "Confirmed, no courier yet",
    unread: "Unread messages",
    unreadHint: "In your WhatsApp inbox",
    reviews: "Reviews to approve",
    reviewsHint: "Not shown in your store yet",
    clear: "Nothing waiting",
    allClear: "All caught up: no orders are waiting for you.",
  },
  ar: {
    title: "بانتظارك الآن",
    toConfirm: "طلبات للتأكيد",
    toConfirmHint: "تنتظر مكالمة",
    toShip: "طلبات للشحن",
    toShipHint: "مؤكدة ولم تُسلَّم لشركة شحن",
    unread: "رسائل غير مقروءة",
    unreadHint: "في صندوق واتساب",
    reviews: "تقييمات للموافقة",
    reviewsHint: "لا تظهر في متجرك بعد",
    clear: "لا شيء في الانتظار",
    allClear: "كل شيء منجز: لا توجد طلبات بانتظارك.",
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
 * Calls due are the one that costs an order by waiting: that tile is lit.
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
    <section
      aria-labelledby="home-needs-you"
      data-slot="needs-you"
      className={cn(
        "rounded-[1.25rem] bg-linear-to-br from-primary to-[color-mix(in_srgb,var(--brand)_66%,#5b21b6)] p-4 dark:from-[color-mix(in_srgb,var(--brand)_45%,#0b1020)] dark:to-[color-mix(in_srgb,var(--brand)_30%,#1b1440)] text-white sm:p-5",
        className
      )}
    >
      <h2 id="home-needs-you" className="text-base font-semibold text-white">
        {t.title}
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-2.5 lg:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
        {tiles.map(({ work, to, icon: Glyph, count }) => {
          const waiting = count > 0;
          const hot = waiting && work === "toConfirm";
          return (
            <li key={work}>
              <ViewLink
                to={to}
                data-hot={hot ? "" : undefined}
                className={cn(
                  "flex h-full flex-col rounded-[0.875rem] p-3.5 transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none motion-reduce:hover:translate-y-0",
                  hot ? "bg-accent-soft ring-2 ring-accent" : waiting ? "bg-paper-raised" : "bg-paper-raised/85"
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className={cn("text-3xl leading-9 font-bold tabular-nums", waiting ? "text-ink" : "text-ink-soft")}>
                    <bdi>{formatCount(count)}</bdi>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-[38px] shrink-0 items-center justify-center rounded-xl",
                      hot ? "bg-accent/20 text-accent-dark" : waiting ? "bg-primary-soft text-primary" : "bg-paper-sunken text-ink-soft"
                    )}
                  >
                    <Glyph className="size-[18px]" />
                  </span>
                </span>
                <span className="mt-1.5 text-sm leading-5 font-semibold text-ink">{t[work]}</span>
                <span className="text-xs leading-5 text-ink-soft">{waiting ? t[`${work}Hint`] : t.clear}</span>
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
