import { useMemo, useState } from "react";
import type { LiveBlock, LivePlace } from "@store-builder/api-client";
import { Card, cn } from "@store-builder/ui";
import { BoardEmpty, RankBars } from "@/components/board";
import { Globe, type GlobePoint } from "@/components/board/Globe";
import { COUNTRY_AT, GOVERNORATE_AT } from "@/components/board/globeData";
import { fmt, useLocale, useT, type Locale, type Messages } from "@/i18n/LocaleContext";
import { formatCount } from "@/lib/analytics";
import { formatMinorMoney } from "@/lib/format";
import { countryName, flagOf } from "@/lib/webAnalytics";
import { formatRate } from "./reports/parts";
import { governorateName } from "./visitors/visitorsStrings";

const STRINGS = {
  en: {
    title: "Today on the map",
    globe: "{n} places visited or ordered today. They are listed beside the globe.",
    against: "The change is against this hour yesterday",
    visits: "Visits",
    orders: "Orders",
    here: "Here now",
    search: "Find a place",
    places: "Today by place",
    row: "{visits} visits · {orders} orders",
    unknown: "elsewhere",
    noPlaces: "No visit with a known place today.",
    noMatch: "No place by that name today.",
    steps: "In the last 10 minutes",
    carts: "Have a cart",
    checkouts: "Checking out",
    purchases: "Ordered",
    customers: "Customers who ordered today",
    new: "New",
    returning: "Returning",
    noCustomers: "No customer has ordered yet today.",
    products: "Today's sales by product",
    units: "{n} units",
    noProducts: "Nothing sold yet today.",
  },
  ar: {
    title: "اليوم على الخريطة",
    globe: "{n} مكان جاءت منه زيارات أو طلبات اليوم، وكلها في القائمة بجانب الكرة الأرضية.",
    against: "التغيير مقارنة بنفس الوقت أمس",
    visits: "زيارات",
    orders: "طلبات",
    here: "موجودون الآن",
    search: "ابحث عن مكان",
    places: "اليوم حسب المكان",
    row: "{visits} زيارة · {orders} طلب",
    unknown: "مكان غير محدد",
    noPlaces: "لا توجد زيارات معروفة المكان اليوم.",
    noMatch: "لا يوجد مكان بهذا الاسم اليوم.",
    steps: "خلال آخر 10 دقائق",
    carts: "لديهم سلة",
    checkouts: "يُتمّون الطلب",
    purchases: "طلبوا",
    customers: "العملاء الذين طلبوا اليوم",
    new: "جدد",
    returning: "عائدون",
    noCustomers: "لم يطلب أي عميل بعد اليوم.",
    products: "مبيعات اليوم حسب المنتج",
    units: "{n} قطعة",
    noProducts: "لا توجد مبيعات بعد اليوم.",
  },
} satisfies Messages;

const keyOf = (place: LivePlace) => `${place.country}:${place.governorate ?? ""}`;
const whereIs = (place: LivePlace) => (place.governorate ? GOVERNORATE_AT[place.governorate] : undefined) ?? COUNTRY_AT[place.country];

const shortName = (place: LivePlace, locale: Locale, intlLocale: string) =>
  place.governorate ? governorateName(place.governorate, locale) : countryName(place.country, intlLocale);

function Places({ places }: { places: LivePlace[] }) {
  const t = useT(STRINGS);
  const { locale, intlLocale } = useLocale();
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState<{ key: string; at: readonly [number, number]; zoom: number } | null>(null);

  const points = useMemo<GlobePoint[]>(
    () =>
      places.flatMap((place) => {
        const at = whereIs(place);
        if (!at) return [];
        const change = place.before ? ((place.visitors - place.before) / place.before) * 100 : null;
        return [{ key: keyOf(place), at, name: shortName(place, locale, intlLocale), value: place.visitors, change, live: place.now > 0, ordered: place.orders > 0 }];
      }),
    [places, locale, intlLocale]
  );
  // A country with governorates of its own beside it: this row is the visits nobody could place closer.
  const split = new Set(places.filter((p) => p.governorate).map((p) => p.country));
  const nameOf = (place: LivePlace) => {
    const country = countryName(place.country, intlLocale);
    if (place.governorate) return governorateName(place.governorate, locale);
    return split.has(place.country) ? `${country}، ${t.unknown}`.replace("،", locale === "ar" ? "،" : ",") : country;
  };
  const q = query.trim().toLowerCase();
  const found = places.filter((place) => {
    const names = [countryName(place.country, "en"), countryName(place.country, "ar"), governorateName(place.governorate, "en", ""), governorateName(place.governorate, "ar", "")];
    return names.some((name) => name.toLowerCase().includes(q));
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <section aria-labelledby="live-map" className="board-globe flex min-w-0 flex-col rounded-[var(--radius-card)] border border-line p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="live-map" className="text-base font-semibold text-ink">
            {t.title}
          </h2>
          <p className="text-xs text-ink-soft">{t.against}</p>
        </div>
        <div className="mt-2 h-80 sm:h-[30rem]">
          <Globe points={points} label={fmt(t.globe, { n: formatCount(points.length) })} focus={focus} />
        </div>
        <ul className="mt-3 flex flex-wrap gap-4 text-xs text-ink-soft">
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[var(--globe-visit)]" aria-hidden />
            {t.visits}
          </li>
          <li className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-[var(--globe-order)]" aria-hidden />
            {t.orders}
          </li>
        </ul>
      </section>

      <Card className="min-w-0 gap-0 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink">{t.places}</h2>
        {places.length === 0 ? (
          <BoardEmpty>{t.noPlaces}</BoardEmpty>
        ) : (
          <>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={t.search}
              placeholder={t.search}
              className="mt-3 h-11 w-full rounded-lg border border-line bg-paper-raised px-3 text-sm text-ink placeholder:text-ink-soft focus:ring-2 focus:ring-primary/30 focus:outline-none"
            />
            {found.length === 0 && <p className="py-4 text-sm text-ink-soft">{t.noMatch}</p>}
            <ul className="mt-2 max-h-80 divide-y divide-line overflow-y-auto">
              {found.map((place) => {
                const at = whereIs(place);
                const key = keyOf(place);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      disabled={!at}
                      aria-pressed={focus?.key === key}
                      onClick={() => at && setFocus({ key, at, zoom: place.governorate ? 6 : 2.5 })}
                      className={cn(
                        "flex min-h-12 w-full items-center gap-3 rounded-lg px-2 py-2 text-start text-sm hover:bg-paper-sunken focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                        focus?.key === key && "bg-primary-soft"
                      )}
                    >
                      <span aria-hidden>{flagOf(place.country)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium text-ink">{nameOf(place)}</span>
                        <span className="block text-xs text-ink-soft">{fmt(t.row, { visits: formatCount(place.visitors), orders: formatCount(place.orders) })}</span>
                      </span>
                      {place.now > 0 && (
                        <span className="shrink-0 rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success">
                          {t.here}: {formatCount(place.now)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
    </div>
  );
}

function Figures({ title, figures, empty }: { title: string; figures: Array<{ label: string; value: number; share?: number }>; empty?: string }) {
  return (
    <Card className="min-w-0 gap-0 p-4 sm:p-5">
      <h2 className="mb-3 text-base font-semibold text-ink">{title}</h2>
      {empty ? (
        <BoardEmpty>{empty}</BoardEmpty>
      ) : (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {figures.map(({ label, value, share }) => (
            <div key={label} className="flex min-w-20 flex-col">
              <dt className="order-2 text-xs text-ink-soft">{label}</dt>
              <dd className="text-2xl font-semibold tracking-tight text-ink tabular-nums">
                <bdi>{formatCount(value)}</bdi>
                {share !== undefined && <span className="ms-2 text-sm font-medium text-ink-soft">{formatRate(share)}</span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}

/** The live view's map and, under it, how far visits got, who buys today and what. Each part waits for a server that sends it. */
export function LiveWorld({ live }: { live: LiveBlock }) {
  const t = useT(STRINGS);
  const { places, steps, customers, products } = live;
  const buyers = customers ? customers.new + customers.returning : 0;
  return (
    <div className="space-y-4">
      {places && <Places places={places} />}
      <div className="grid gap-4 lg:grid-cols-3">
        {steps && (
          <Figures
            title={t.steps}
            figures={[
              { label: t.carts, value: steps.carts },
              { label: t.checkouts, value: steps.checkouts },
              { label: t.purchases, value: steps.purchases },
            ]}
          />
        )}
        {customers && (
          <Figures
            title={t.customers}
            empty={buyers === 0 ? t.noCustomers : undefined}
            figures={[
              { label: t.new, value: customers.new, share: (customers.new / buyers) * 100 },
              { label: t.returning, value: customers.returning, share: (customers.returning / buyers) * 100 },
            ]}
          />
        )}
        {products && (
          <Card className="min-w-0 gap-0 p-4 sm:p-5">
            <h2 className="mb-3 text-base font-semibold text-ink">{t.products}</h2>
            <RankBars
              empty={t.noProducts}
              currentLabel=""
              previousLabel=""
              rows={products.map((product) => ({
                key: product.id,
                label: product.name,
                value: product.sales,
                display: formatMinorMoney(product.sales, live.currency),
                note: fmt(t.units, { n: formatCount(product.units) }),
                to: `/catalog/${product.id}`,
              }))}
            />
          </Card>
        )}
      </div>
    </div>
  );
}
