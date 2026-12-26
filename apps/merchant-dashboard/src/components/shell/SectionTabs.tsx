import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { NavBadge } from "@/components/shell/NavBadge";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { FEWER_PRODUCT_TABS_ENABLED } from "@/lib/features";
import { NAV_LABELS, REWARDS_PAGES, findNavItem, isNavItemVisible, navFamily } from "@/lib/navigation";
import { featureAppOf } from "@/lib/appPages";
import { useInstalledApps } from "@/lib/installedApps";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useKnownWorkCounts } from "@/lib/workCounts";

const STRINGS = {
  en: { label: "{name}: pages" },
  ar: { label: "صفحات {name}" },
} satisfies Messages;

/** Offers, discount codes and gift cards draw their own row of tabs under their title (pages/offers/hub/OffersHub.tsx). */
const OWN_TABS = "/offers";

/** Its address names the section open (/store-settings/seo): every one of them is still the page itself. */
const SECTIONED = "/store-settings";

/**
 * Pages few stores sell from, kept off the products' row when
 * FEWER_PRODUCT_TABS_ENABLED is on: a shop of clothes or toys read ten tabs
 * to find its sizes. Still a tab while it is the page open, so no one is lost.
 */
const QUIET_TABS = new Set(["/digital", "/courses", "/shoppable-images"]);

/**
 * Screens of one kind, one press apart, over the page: products, digital
 * products and courses; profit and ad spend; the reports. They share one row
 * of the side menu (lib/navigation.ts `under`), and the open one is filled as
 * that row is, so they do not read as one more filter of the page. Shown on the screens
 * themselves, not on what is opened from them (one product, one order).
 */
export function SectionTabs() {
  const t = useT(STRINGS);
  const labels = useT(NAV_LABELS);
  const { pathname } = useLocation();
  const { currentWorkspace } = useWorkspace();
  const plan = usePlanFeatures();
  const apps = useInstalledApps();
  const counts = useKnownWorkCounts(currentWorkspace?.id);
  const here = findNavItem(pathname);
  const row = useRef<HTMLUListElement>(null);
  // On a phone the row is wider than the screen: the page that is open is brought into it.
  useEffect(() => {
    const list = row.current;
    const open = list?.querySelector('[aria-current="page"]');
    if (!list || !open || list.scrollWidth <= list.clientWidth) return;
    const box = list.getBoundingClientRect();
    const tab = open.getBoundingClientRect();
    list.scrollLeft += tab.left + tab.width / 2 - (box.left + box.width / 2);
  }, [pathname, here, counts]);
  if (!here || (here.to !== pathname && here.to !== SECTIONED && !REWARDS_PAGES.includes(pathname)) || (here.under ?? here.to) === OWN_TABS) return null;
  // An app of the library stands alone: beside it only the other pages of the same app (stock locations and transfers).
  const app = featureAppOf(here.to);
  const family = navFamily(here).filter((item) => (app ? featureAppOf(item.to) === app : !featureAppOf(item.to)));
  const tabs = family.filter((item) => isNavItemVisible(item, currentWorkspace?.permissions) && !(item.plan && plan.gated(item.plan)))
    // A page the store removed (pages/apps) is a tab only while it is the page open.
    .filter((item) => item === here || !apps.hides(item.to))
    .filter((item) => item === here || !(item.offTabs || (FEWER_PRODUCT_TABS_ENABLED && QUIET_TABS.has(item.to))));
  if (tabs.length < 2) return null;

  return (
    <nav aria-label={fmt(t.label, { name: labels[tabs[0].key] })} data-slot="section-tabs" className="w-full shrink-0 px-4 pt-3 sm:px-6 md:px-0 md:pt-3.5">
      {/* One line that slides under a finger on a phone; it wraps where there is room. */}
      <ul ref={row} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[0.875rem] border border-line bg-paper-raised p-1 [scrollbar-width:none] md:flex-wrap [&::-webkit-scrollbar]:hidden">
        {tabs.map((item) => {
          const current = item === here;
          return (
            <li key={item.to} className="shrink-0">
              <ViewLink
                to={item.to}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center rounded-[0.625rem] px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:h-11",
                  current ? "bg-primary font-semibold text-primary-foreground" : "text-ink-soft hover:text-ink"
                )}
              >
                {labels[item.key]}
                {item.badge && <NavBadge kind={item.badge} count={counts[item.badge]} onBrand={current} className="ms-1.5" />}
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
