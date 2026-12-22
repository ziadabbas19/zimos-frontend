import { insightsGetOverview } from "@store-builder/api-client";
import { Card, cn } from "@store-builder/ui";
import { Change } from "@/components/board";
import { HelpMark } from "@/components/HelpMark";
import { IconCash, IconOrders, IconPeople } from "@/components/icons";
import { IconTile } from "@/components/IconTile";
import { ViewLink } from "@/components/ViewLink";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { formatMinorMoney } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { againstUsual, dayNumbers, rememberedUsual, usualDay, usualWindows, verdictOf, type Verdict } from "./usual";

const STRINGS = {
  en: {
    title: "Today so far",
    hint: "Against the average of the same weekday, up to this hour, over the last 4 weeks.",
    orders: "Orders",
    sales: "Total sales",
    visits: "Visits",
    usually: "Usually {value}",
    above: "More orders than usual. See what is selling, and check its stock.",
    fewerVisits: "Fewer orders than usual, because fewer people came. Check your ads and links.",
    fewerCheckouts: "Fewer orders than usual: people come, but fewer start an order. Look at your prices, offers and product pages.",
    fewerPurchases: "Fewer orders than usual: people start an order and do not finish it. Try an order yourself, delivery price and payment included.",
    below: "Fewer orders than usual, a little at every step.",
    see: "See more",
  },
  ar: {
    title: "اليوم حتى الآن",
    hint: "مقارنةً بمتوسط نفس اليوم من الأسبوع حتى هذه الساعة، خلال آخر 4 أسابيع.",
    orders: "الطلبات",
    sales: "إجمالي المبيعات",
    visits: "الزيارات",
    usually: "المعتاد {value}",
    above: "طلبات أكثر من المعتاد. اعرف ما الذي يُباع وتأكد من مخزونه.",
    fewerVisits: "طلبات أقل من المعتاد لأن الزيارات أقل. راجع إعلاناتك وروابطك.",
    fewerCheckouts: "طلبات أقل من المعتاد: الزوار يدخلون، لكن من يبدأ الطلب أقل. راجع الأسعار والعروض وصفحات المنتجات.",
    fewerPurchases: "طلبات أقل من المعتاد: العملاء يبدؤون الطلب ولا يكملونه. جرّب الطلب بنفسك، بسعر التوصيل والدفع.",
    below: "طلبات أقل من المعتاد، بفارق بسيط في كل خطوة.",
    see: "التفاصيل",
  },
} satisfies Messages;

/** Where the answer to each verdict is. */
const NEXT: Partial<Record<Verdict, string>> = {
  above: "/analytics/products",
  fewerVisits: "/analytics/attribution",
  fewerCheckouts: "/analytics/web",
  fewerPurchases: "/abandoned-carts",
  below: "/analytics",
};

/**
 * Is today an ordinary day, and if not, where did it differ? The day's three
 * numbers beside what is usual by this hour, and one sentence only when it is not. An extra on the
 * page: when today cannot be read, it is not there; when the weeks before
 * cannot, the numbers stand alone.
 */
export function Today({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const read = (window: { from: string; to: string }) => insightsGetOverview(apiClient, workspaceId, { ...window, compare: "none" });
  const now = useAsync(() => read(usualWindows().today), [workspaceId]);
  // The weeks before only once today has answered, and once an hour: four reads a visit would be the page's heaviest part.
  const ready = Boolean(now.data);
  const before = useAsync(
    () =>
      ready
        ? rememberedUsual(workspaceId, () => Promise.all(usualWindows().before.map((window) => read(window).then(dayNumbers))).then(usualDay)).catch(() => null)
        : Promise.resolve(null),
    [workspaceId, ready]
  );
  if (!now.data) return null;

  const today = dayNumbers(now.data);
  const usual = before.data ?? null;
  const verdict = verdictOf(today, usual);
  const to = NEXT[verdict];
  const money = (value: number) => formatMinorMoney(value, now.data!.currency);
  // The sales first: the figure a merchant opens the page for.
  const cells = [
    { key: "sales", to: "/analytics", icon: IconCash, tone: "green", show: money },
    { key: "orders", to: "/orders", icon: IconOrders, tone: "orange", show: formatCount },
    { key: "visits", to: "/analytics/web", icon: IconPeople, tone: "cyan", show: formatCount },
  ] as const;

  return (
    <Card role="region" aria-labelledby="home-today" data-slot="today" className={cn("board-card gap-0 overflow-hidden p-0", className)}>
      <div className="flex items-center gap-1.5 border-b border-line px-4 py-3">
        <h2 id="home-today" className="text-[15px] leading-6 font-bold text-ink">
          {t.title}
        </h2>
        <HelpMark>{t.hint}</HelpMark>
      </div>
      <ul className="-me-px -mb-px grid grid-cols-2 sm:grid-cols-3">
        {cells.map(({ key, to: page, icon: Glyph, tone, show }) => {
          // No usual worth a figure, no dash either.
          const change = againstUsual(today[key], usual, key) ?? undefined;
          return (
            <li key={key} className={cn("border-e border-b border-line", key === "sales" && "max-sm:col-span-2")}>
              <ViewLink
                to={page}
                className="block h-full px-4 py-3.5 transition-colors hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none"
              >
                <span className="flex items-start justify-between gap-1.5 text-[13px] leading-5 font-medium text-ink-soft">
                  {t[key]}
                  <IconTile tone={tone} className="-mb-3 size-8 [&>svg]:size-[18px]">
                    <Glyph strokeWidth={1.75} />
                  </IconTile>
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <bdi className="text-xl leading-8 font-semibold tracking-tight text-ink tabular-nums sm:text-2xl">{show(today[key])}</bdi>
                  {change !== undefined && <Change pill percent={change} />}
                </span>
                {usual && <span className="block text-xs leading-5 text-ink-soft">{fmt(t.usually, { value: show(Math.round(usual[key])) })}</span>}
              </ViewLink>
            </li>
          );
        })}
      </ul>
      {!before.loading && verdict !== "few" && verdict !== "usual" && (
        // A note under the figures, not one more card: it reads them, it is not one.
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line bg-primary-soft/60 px-4 py-2.5" data-verdict={verdict}>
          <p className="min-w-0 flex-1 text-[13px] leading-5 font-medium text-ink">{t[verdict]}</p>
          {to && (
            <ViewLink to={to} className="shrink-0 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-3">
              {t.see}
            </ViewLink>
          )}
        </div>
      )}
    </Card>
  );
}
