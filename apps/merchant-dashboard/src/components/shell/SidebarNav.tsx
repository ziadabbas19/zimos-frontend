import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import type { PlanFeatureKey } from "@store-builder/api-client";
import { cn } from "@store-builder/ui";
import { GiftMark } from "@/components/GiftMark";
import { ViewLink } from "@/components/ViewLink";
import { ZimosLogo, ZimosMark } from "@/components/ZimosLogo";
import { NavBadge } from "@/components/shell/NavBadge";
import { SidebarTools } from "@/components/shell/SidebarTools";
// The menu is on every page, most of them without a tile: it brings the colours itself.
import "@/components/iconTile.css";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import {
  NAV_GROUPS,
  NAV_GROUP_LABELS,
  NAV_LABELS,
  findNavItem,
  isNavItemVisible,
  rowBadges,
  sidebarRow,
  type NavBadge as NavBadgeKind,
  type NavGroup,
  type NavItem,
} from "@/lib/navigation";
import { formatPercent } from "@/lib/format";
import { prefetchProps } from "@/lib/prefetch";
import { useInstalledApps } from "@/lib/installedApps";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useWorkCounts, type WorkCounts } from "@/lib/workCounts";

const STRINGS = {
  en: {
    navLabel: "Main navigation",
    dashboardAria: "Zimos dashboard",
    dashboardAriaNamed: "{name} — Zimos dashboard",
  },
  ar: {
    navLabel: "القائمة الرئيسية",
    dashboardAria: "لوحة تحكم زيموس",
    dashboardAriaNamed: "{name} — لوحة تحكم زيموس",
  },
} satisfies Messages;

/**
 * What this member can open of a group: entries their role cannot are left
 * out, and so is anything in `skip` — the phone menu passes the dock's own
 * pages there, so nothing is listed twice — and an entry whose plan feature
 * (NavItem.plan) is `planGated` (lib/usePlanFeatures).
 */
export function visibleNavItems(
  group: NavGroup,
  permissions: readonly string[] | null | undefined,
  skip?: ReadonlySet<string>,
  planGated?: (feature: PlanFeatureKey) => boolean
): NavItem[] {
  return group.items.filter((item) => isNavItemVisible(item, permissions) && !skip?.has(item.to) && !(item.plan && planGated?.(item.plan)));
}

const ROW =
  "group/row relative flex items-center gap-[11px] rounded-[0.6875rem] text-sm font-medium transition-[background-color,color,scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";
/** Side menu: 38px with a mouse, 44px under a finger. Folded to a rail (`data-rail` on the menu) only the icon is drawn. */
const ROW_RAIL = "zimos-menu-row h-9.5 px-3 pointer-coarse:h-11 group-data-rail/menu:justify-center group-data-rail/menu:px-0";
/** Phone menu: a 48px tile; a long Arabic label takes a second line instead of being cut. */
const ROW_SHEET = "zimos-menu-tile min-h-12 py-1.5 ps-3.5 pe-3";

export interface NavRowProps {
  item: NavItem;
  label: string;
  /** The shell's shared counts of waiting work. */
  counts: WorkCounts;
  /** The counts the row shows: its own (`item.badge`) unless it stands for its tabs too (`rowBadges`). */
  badges?: readonly NavBadgeKind[];
  /** This row is where you are: the filled brand pill. */
  current?: boolean;
  /** `rail` — a line of the side menu. `sheet` — a tile of the phone menu. */
  variant?: "rail" | "sheet";
  onNavigate?: () => void;
}

/**
 * One destination: icon, label, and the count of work waiting there. The same
 * row draws the side menu, the pinned shortcuts and the phone menu.
 *
 * In the side menu it is a <ViewLink> (prefetch + view transition). In the
 * phone menu it is a plain prefetching <Link>: there the sheet going away
 * is the transition, and a view transition would paint the page over it.
 *
 * The row of a present (NavItem.gift) keeps the shape of the others: its box is
 * in the brand's colours, its lid lifts under the pointer, and its share is on a tag.
 */
export function NavRow({ item, label, counts, badges = item.badge ? [item.badge] : [], current = false, variant = "rail", onNavigate }: NavRowProps) {
  const sheet = variant === "sheet";
  const Icon = item.icon;
  const className = cn(
    ROW,
    sheet ? ROW_SHEET : ROW_RAIL,
    current ? "bg-primary text-primary-foreground" : item.gift ? "bg-primary-soft text-ink" : sheet ? "bg-paper-sunken text-ink" : "text-ink hover:bg-paper-sunken"
  );
  const body = (
    <>
      {item.gift ? (
        <GiftMark onBrand={current} className={cn("shrink-0", sheet ? "size-6" : "size-[22px] -ms-0.5")} />
      ) : (
        <Icon
          // The current row's glyph is drawn heavier, the way a filled one reads; the others keep the colour of what they open.
          strokeWidth={current ? 2.25 : 1.75}
          data-tone={current ? undefined : item.tone}
          className={cn("shrink-0", sheet ? "size-5" : "size-[18px]", !current && (item.tone ? "icon-tone" : "text-ink-soft group-hover/row:text-ink"))}
          aria-hidden
        />
      )}
      <span className={cn("min-w-0 flex-1", sheet ? "line-clamp-2 leading-tight" : "truncate group-data-rail/menu:sr-only")}>{label}</span>
      {item.gift && (
        <span
          data-slot="gift-tag"
          dir="ltr"
          className={cn(
            "inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] leading-none font-semibold tabular-nums",
            current ? "bg-current/20" : "bg-primary text-primary-foreground",
            !sheet && "group-data-rail/menu:hidden"
          )}
        >
          {formatPercent(item.gift)}
        </span>
      )}
      {badges
        .filter((kind) => counts[kind])
        .map((kind, index) => (
          // Folded to icons there is room for one count: the most pressing.
          <NavBadge key={kind} kind={kind} count={counts[kind]} onBrand={current} className={cn(!sheet && (index === 0 ? "group-data-rail/menu:absolute group-data-rail/menu:-end-1 group-data-rail/menu:-top-1" : "group-data-rail/menu:hidden"))} />
        ))}
    </>
  );

  if (sheet) {
    return (
      <Link
        to={item.to}
        {...prefetchProps(item.to)}
        aria-current={current ? "page" : undefined}
        onClick={onNavigate}
        data-slot="menu-row"
        className={className}
      >
        {body}
      </Link>
    );
  }
  return (
    <ViewLink to={item.to} title={label} aria-current={current ? "page" : undefined} onClick={onNavigate} data-slot="menu-row" className={className}>
      {body}
    </ViewLink>
  );
}

/** The group with no heading (settings, support): it stands at the foot, not in the list. */
const FOOT_GROUP = "config";

/**
 * The side menu's contents: the ZIMOS logo, the list — pinned shortcuts first,
 * then the groups, each always open under its heading and a hairline — and, in
 * reach at the foot wherever the list is scrolled to, settings and support, then a
 * row of small icons: the language, light or dark, the assistant (SidebarTools).
 * The entries, their order and who sees each one come from lib/navigation.ts.
 * The stores and who is signed in are in the toolbar (AccountMenu.tsx).
 *
 * Screens of one kind are one row here and tabs over the page (SectionTabs),
 * so the list stays short enough to be read, not searched. Folded to a rail
 * (`data-rail` on the menu, DashboardLayout) the same markup shows icons only.
 * `shortcuts` is the pinned group (SidebarShortcuts) and `fold` the arrow across
 * from the logo (SidebarFold), both passed in by the layout.
 */
export function SidebarNav({ shortcuts, fold }: { shortcuts?: ReactNode; fold?: ReactNode }) {
  const { currentWorkspace } = useWorkspace();
  const location = useLocation();
  const t = useT(STRINGS);
  const navLabels = useT(NAV_LABELS);
  const groupLabels = useT(NAV_GROUP_LABELS);
  const permissions = currentWorkspace?.permissions;
  const counts = useWorkCounts(currentWorkspace?.id, permissions);
  const storeName = currentWorkspace?.name;
  const plan = usePlanFeatures();
  const apps = useInstalledApps();
  const canSee = (item: NavItem) => isNavItemVisible(item, permissions) && !(item.plan && plan.gated(item.plan)) && !apps.hides(item.to);

  // One row is "here": the one the page is reached from. Same longest-match rule as the breadcrumb.
  const here = findNavItem(location.pathname);
  const activeTo = here && sidebarRow(here, canSee)?.to;

  // Entries this role cannot use are left out.
  const rowsOf = (group: NavGroup) => group.items.filter((item) => canSee(item) && sidebarRow(item, canSee) === item);
  const row = (item: NavItem) => (
    <NavRow key={item.to} item={item} label={navLabels[item.key]} counts={counts} badges={rowBadges(item, canSee)} current={item.to === activeTo} />
  );
  const foot = NAV_GROUPS.filter((group) => group.id === FOOT_GROUP).flatMap(rowsOf);

  // The list is longer than the pane: bring the current row into view when the page changes.
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const scroller = scrollRef.current;
    const current = scroller?.querySelector<HTMLElement>('a[aria-current="page"]');
    if (!scroller || !current) return;
    const pane = scroller.getBoundingClientRect();
    const at = current.getBoundingClientRect();
    if (at.top < pane.top + 12) scroller.scrollTop -= pane.top + 12 - at.top;
    else if (at.bottom > pane.bottom - 24) scroller.scrollTop += at.bottom - (pane.bottom - 24);
  }, [activeTo]);

  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 px-2.5 pt-3 group-data-rail/menu:flex-col group-data-rail/menu:gap-1.5">
        <ViewLink
          to="/"
          className="flex h-10 min-w-0 items-center rounded-xl ps-2 transition-opacity group-data-rail/menu:justify-center group-data-rail/menu:px-0 hover:opacity-80 motion-reduce:transition-none"
          aria-label={storeName ? fmt(t.dashboardAriaNamed, { name: storeName }) : t.dashboardAria}
        >
          <span className="flex items-center group-data-rail/menu:hidden">
            <ZimosLogo height={23} />
          </span>
          <span className="hidden group-data-rail/menu:block">
            <ZimosMark size={28} />
          </span>
        </ViewLink>
        {fold}
      </div>

      {/* The first row stands on one line with the tabs over the page (SectionTabs). Folded, the arrow under the mark already takes it lower. */}
      <nav aria-label={t.navLabel} className="mt-3.75 flex min-h-0 flex-1 flex-col group-data-rail/menu:mt-1">
        {/* No scrollbar is drawn (it would take a strip off the rows on Windows);
            the list fades out at both ends instead. */}
        <div
          ref={scrollRef}
          className="zimos-menu-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pt-2.5 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {shortcuts}
          {NAV_GROUPS.filter((group) => group.id !== FOOT_GROUP).map((group, index) => {
            // A group left empty goes too.
            const items = rowsOf(group);
            if (items.length === 0) return null;
            const heading = group.labelKey ? groupLabels[group.labelKey] : null;
            const headingId = `zimos-nav-${group.id}`;
            return (
              <div
                key={group.id}
                role="group"
                aria-labelledby={heading ? headingId : undefined}
                className={cn(index > 0 && "zimos-menu-group mt-2 border-t border-line pt-2")}
              >
                {heading && (
                  <h3
                    id={headingId}
                    className="zimos-menu-heading flex h-7 items-center truncate px-3 font-sans text-[12px] font-semibold tracking-normal text-ink-soft group-data-rail/menu:sr-only"
                  >
                    {heading}
                  </h3>
                )}
                <div className="flex flex-col gap-0.5">{items.map(row)}</div>
              </div>
            );
          })}
        </div>
        <div data-slot="menu-foot" className="zimos-menu-foot flex shrink-0 flex-col gap-0.5 border-t border-line p-2.5">
          {foot.map(row)}
          <SidebarTools />
        </div>
      </nav>
    </>
  );
}
