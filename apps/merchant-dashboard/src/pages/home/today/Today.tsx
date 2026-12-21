import { insightsGetOverview } from "@store-builder/api-client";
import { Card } from "@store-builder/ui";
import { StatCard } from "@/components/board";
import { ViewLink } from "@/components/ViewLink";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { apiClient } from "@/lib/apiClient";
import { formatMinorMoney } from "@/lib/format";
import { useAsync } from "@/lib/useAsync";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { dayNumbers, usualDay, usualWindows, verdictOf, type Verdict } from "./usual";

const STRINGS = {
  en: {
    title: "Today so far",
    hint: "Against the average of the same weekday, up to this hour, over the last 4 weeks.",
    orders: "Orders",
    sales: "Total sales",
    visits: "Visits",
    usually: "Usually {value}",
    few: "Too few orders by this hour to tell an ordinary day from another.",
    usual: "An ordinary day for your store.",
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
    few: "الطلبات حتى هذه الساعة أقل من أن تُقارن بيوم معتاد.",
    usual: "يوم معتاد لمتجرك.",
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
 * numbers beside what is usual by this hour, and one sentence. An extra on the
 * page: when today cannot be read, it is not there; when the weeks before
 * cannot, the numbers stand alone.
 */
export function Today({ className }: { className?: string }) {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const read = (window: { from: string; to: string }) => insightsGetOverview(apiClient, workspaceId, { ...window, compare: "none" });
  const now = useAsync(() => read(usualWindows().today), [workspaceId]);
  const before = useAsync(
    () => Promise.all(usualWindows().before.map((window) => read(window).then(dayNumbers))).then(usualDay).catch(() => null),
    [workspaceId]
  );
  if (!now.data) return null;

  const today = dayNumbers(now.data);
  const usual = before.data ?? null;
  const verdict = verdictOf(today, usual);
  const to = NEXT[verdict];
  const money = (value: number) => formatMinorMoney(value, now.data!.currency);
  const cells = [
    { key: "orders", to: "/orders", show: formatCount },
    { key: "visits", to: "/analytics/web", show: formatCount },
    { key: "sales", to: "/analytics", show: money },
  ] as const;

  return (
    <section aria-labelledby="home-today" className={className}>
      <h2 id="home-today" className="text-base font-semibold text-ink">
        {t.title}
      </h2>
      <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">{t.hint}</p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {cells.map(({ key, to: page, show }) => (
          // Two to a row on a phone: the sales, the longest figure, take the second.
          <div key={key} className={key === "sales" ? "max-sm:col-span-2" : undefined}>
            <StatCard
              label={t[key]}
              value={show(today[key])}
              note={usual ? fmt(t.usually, { value: show(Math.round(usual[key])) }) : undefined}
              to={page}
            />
          </div>
        ))}
      </div>
      {!before.loading && (
        <Card className="mt-3 flex-row flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3" data-verdict={verdict}>
          <p className="min-w-0 flex-1 text-sm text-ink">{t[verdict]}</p>
          {to && (
            <ViewLink to={to} className="shrink-0 rounded text-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:py-3">
              {t.see}
            </ViewLink>
          )}
        </Card>
      )}
    </section>
  );
}
