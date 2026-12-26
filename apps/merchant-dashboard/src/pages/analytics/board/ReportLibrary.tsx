import { useState, type MouseEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@store-builder/ui";
import { IconChart, IconCustomers, IconSearch } from "@/components/icons";
import { ReportLinks, type ReportLinkItem } from "@/components/report";
import { useWorkspace } from "@/context/WorkspaceContext";
import { STORE_REPORTS_ENABLED } from "@/lib/features";
import { hasPermission } from "@/lib/permissions";
import { noteReportOpened, recentReports } from "@/lib/recentReports";
import { useReportPins } from "@/lib/reportPins";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { NAV_GROUPS, NAV_LABELS, isNavItemVisible } from "@/lib/navigation";
import { matchScore } from "@/lib/search/match";
import { useLocale, useT, textIn, type Messages } from "@/i18n/LocaleContext";
import { STORE_REPORT_ROUTES, STORE_REPORT_STRINGS, storeReportPath } from "../storeReports/storeReportStrings";
import { EXPLORE_PATH, exploreLink, withRange, type BoardMetric, type ExploreBy } from "./boardMetrics";
import { exploreTitle } from "./boardWords";
import { BOARD_CATALOG, BOARD_CATEGORIES, isNumber } from "./cardCatalog";
import { LIST_PATH, LIST_REPORTS, type ListCategory } from "./listReports";
import { PinButton } from "./PinButton";

const STRINGS = {
  en: { search: "Search reports", none: "No report matches your search.", pages: "Report pages", accounts: "Accounts and stock", finance: "Money", pinned: "Pinned", recent: "Recently opened", rfm: "Customer groups (RFM)" },
  ar: { search: "ابحث في التقارير", none: "لا يوجد تقرير يطابق بحثك.", pages: "صفحات التقارير", accounts: "الحسابات والمخزون", finance: "الأموال", pinned: "المثبتة", recent: "فتحتها مؤخرًا", rfm: "مجموعات العملاء (RFM)" },
} satisfies Messages;

interface Listed extends ReportLinkItem {
  /** What a pin keeps. */
  id: string;
  titles: string[];
}

/** Reports of the explorer worth their own name in the list, beside those the board's cards open. */
const EXPLORED: Array<[ListCategory, BoardMetric, ExploreBy]> = [
  ["sales", "grossSales", "time"],
  ["sales", "deliveredSales", "time"],
  ["sales", "netSales", "product"],
  ["sales", "discounts", "product"],
  ["sales", "units", "product"],
  ["sales", "averageOrderValue", "channel"],
  ["behaviour", "conversionRate", "device"],
  ["behaviour", "conversionRate", "landing"],
  ["acquisition", "conversionRate", "source"],
  ["acquisition", "sessions", "source"],
  ["customers", "returningCustomerRate", "time"],
  ["orders", "orders", "time"],
  ["orders", "ordersFulfilled", "time"],
  ["orders", "orders", "stage"],
  ["orders", "orders", "governorate"],
  ["orders", "orders", "payment"],
  ["orders", "deliveryRate", "carrier"],
  ["orders", "deliveryRate", "governorate"],
  ["orders", "returnRate", "product"],
  ["orders", "returnRate", "governorate"],
];

/** Every report by subject, with one search over all of them: the board's own, the analytics pages and the store reports. */
export function ReportLibrary() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");
  const workspaceId = useWorkspaceId();
  const pins = useReportPins(workspaceId);
  // Read once: the list is left the moment a report opens, so nothing here changes under it.
  const [recent] = useState(() => recentReports(workspaceId));

  const listsOf = (category: ListCategory): Listed[] =>
    LIST_REPORTS.filter((def) => def.category === category && (!def.needs || hasPermission(currentWorkspace?.permissions, def.needs))).map((def) => ({
      id: def.id,
      to: withRange(`${LIST_PATH}/${def.id}`, params),
      icon: def.icon,
      title: textIn(def.title, locale),
      titles: [def.title.en, def.title.ar],
    }));
  const groups: Array<{ title: string; items: Listed[] }> = BOARD_CATEGORIES.order
    // Money is its own group below, made of its lists only.
    .filter((category) => category !== "numbers" && category !== "reports" && category !== "finance")
    .map((category) => {
      const cards = BOARD_CATALOG.filter((def) => !isNumber(def) && def.category === category && def.to);
      return {
        title: textIn(BOARD_CATEGORIES.labels, locale)[category],
        items: [
          ...cards.map((def) => ({ id: def.id, to: withRange(def.to!, params), icon: def.icon, title: textIn(def.title, locale), titles: [def.title.en, def.title.ar] })),
          ...EXPLORED.filter(([group, metric, by]) => group === category && !cards.some((def) => def.to === exploreLink(metric, by))).map(([, metric, by]) => ({
            id: `${metric}:${by}`,
            to: withRange(exploreLink(metric, by), params),
            icon: IconChart,
            title: exploreTitle(locale, metric, by),
            titles: [exploreTitle("en", metric, by), exploreTitle("ar", metric, by)],
          })),
          ...listsOf(category),
        ],
      };
    });
  groups.splice(1, 0, { title: t.finance, items: listsOf("finance") });
  groups.push({
    title: t.pages,
    items: (NAV_GROUPS.find((group) => group.id === "analytics")?.items ?? [])
      .filter((item) => item.to !== EXPLORE_PATH && isNavItemVisible(item, currentWorkspace?.permissions))
      .map((item) => ({ id: item.to, to: item.to, icon: item.icon, title: textIn(NAV_LABELS, locale)[item.key], titles: [NAV_LABELS.en[item.key], NAV_LABELS.ar[item.key]] })),
  });
  if (STORE_REPORTS_ENABLED) {
    // A tab of the Customers page, looked for here all the same.
    if (hasPermission(currentWorkspace?.permissions, "customers.view")) {
      groups
        .find((group) => group.title === textIn(BOARD_CATEGORIES.labels, locale).customers)
        ?.items.push({ id: "rfm_groups", to: "/customers?tab=groups", icon: IconCustomers, title: t.rfm, titles: [STRINGS.en.rfm, STRINGS.ar.rfm] });
    }
    groups.push({
      title: t.accounts,
      items: STORE_REPORT_ROUTES.map(({ slug, key }) => ({
        id: storeReportPath(slug),
        to: storeReportPath(slug),
        title: textIn(STORE_REPORT_STRINGS, locale)[key],
        titles: [STORE_REPORT_STRINGS.en[key], STORE_REPORT_STRINGS.ar[key]],
      })),
    });
  }

  const searching = query.trim() !== "";
  // A pinned report keeps its place below as well: that is where it is looked for by subject.
  const all = new Map(groups.flatMap((group) => group.items).map((item) => [item.id, item]));
  const pinned = { title: t.pinned, items: (pins ?? []).flatMap((id) => all.get(id) ?? []) };
  // What was opened lately, less what is pinned: that already sits at the top.
  const lately = { title: t.recent, items: recent.filter((id) => !pins?.includes(id)).flatMap((id) => all.get(id) ?? []) };
  const byLink = new Map([...all.values()].map((item) => [item.to, item.id]));
  // Every link of the list, whichever group it is drawn in, leaves its report on the trail.
  const noteOpened = (event: MouseEvent) => {
    const href = (event.target as HTMLElement).closest("a")?.getAttribute("href");
    const id = href ? byLink.get(href) : undefined;
    if (id) noteReportOpened(workspaceId, id);
  };
  const pin = (item: Listed): Listed & { action: ReactNode } => ({ ...item, action: <PinButton id={item.id} title={item.title} /> });
  const shown = [...(searching ? [] : [pinned, lately]), ...groups]
    .map((group) => ({ ...group, items: searching ? group.items.filter((item) => matchScore(query, { titles: item.titles }) > 0) : group.items }))
    .filter((group) => group.items.length > 0);

  return (
    <div>
      <div className="relative mb-5 max-w-md">
        <IconSearch className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t.search} placeholder={t.search} className="ps-9 pointer-coarse:h-11" />
      </div>
      {shown.length === 0 ? (
        <p role="status" className="text-sm text-ink-soft">
          {t.none}
        </p>
      ) : (
        <div onClickCapture={noteOpened} className="grid min-w-0 items-start gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((group) => (
            <ReportLinks key={group.title} title={group.title} items={group.items.map(pin)} />
          ))}
        </div>
      )}
    </div>
  );
}
