import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Input } from "@store-builder/ui";
import { IconSearch } from "@/components/icons";
import { ReportLinks, type ReportLinkItem } from "@/components/report";
import { useWorkspace } from "@/context/WorkspaceContext";
import { STORE_REPORTS_ENABLED } from "@/lib/features";
import { NAV_GROUPS, NAV_LABELS, isNavItemVisible } from "@/lib/navigation";
import { matchScore } from "@/lib/search/match";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { STORE_REPORT_ROUTES, STORE_REPORT_STRINGS, storeReportPath } from "../storeReports/storeReportStrings";
import { EXPLORE_PATH, withRange } from "./boardMetrics";
import { BOARD_CATALOG, BOARD_CATEGORIES, isNumber } from "./cardCatalog";

const STRINGS = {
  en: { search: "Search reports", none: "No report matches your search.", pages: "Report pages", accounts: "Accounts and stock" },
  ar: { search: "ابحث في التقارير", none: "لا يوجد تقرير يطابق بحثك.", pages: "صفحات التقارير", accounts: "الحسابات والمخزون" },
} satisfies Messages;

interface Listed extends ReportLinkItem {
  titles: string[];
}

/** Every report by subject, with one search over all of them: the board's own, the analytics pages and the store reports. */
export function ReportLibrary() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { currentWorkspace } = useWorkspace();
  const [params] = useSearchParams();
  const [query, setQuery] = useState("");

  const groups: Array<{ title: string; items: Listed[] }> = BOARD_CATEGORIES.order.map((category) => ({
    title: BOARD_CATEGORIES.labels[locale][category],
    items: BOARD_CATALOG.filter((def) => !isNumber(def) && def.category === category && def.to).map((def) => ({
      to: withRange(def.to!, params),
      icon: def.icon,
      title: def.title[locale],
      titles: [def.title.en, def.title.ar],
    })),
  }));
  groups.push({
    title: t.pages,
    items: (NAV_GROUPS.find((group) => group.id === "analytics")?.items ?? [])
      .filter((item) => item.to !== EXPLORE_PATH && isNavItemVisible(item, currentWorkspace?.permissions))
      .map((item) => ({ to: item.to, icon: item.icon, title: NAV_LABELS[locale][item.key], titles: [NAV_LABELS.en[item.key], NAV_LABELS.ar[item.key]] })),
  });
  if (STORE_REPORTS_ENABLED) {
    groups.push({
      title: t.accounts,
      items: STORE_REPORT_ROUTES.map(({ slug, key }) => ({
        to: storeReportPath(slug),
        title: STORE_REPORT_STRINGS[locale][key],
        titles: [STORE_REPORT_STRINGS.en[key], STORE_REPORT_STRINGS.ar[key]],
      })),
    });
  }

  const searching = query.trim() !== "";
  const shown = groups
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
        <div className="grid min-w-0 items-start gap-x-4 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
          {shown.map((group) => (
            <ReportLinks key={group.title} title={group.title} items={group.items} />
          ))}
        </div>
      )}
    </div>
  );
}
