import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { cn } from "@store-builder/ui";
import { ZimosLogo, ZimosMark } from "@/components/ZimosLogo";
import { SidebarAccount } from "@/components/shell/SidebarAccount";
import { useLocale, useT } from "@/i18n/LocaleContext";
import { findNavItem, useVisibleNav, type NavItem } from "@/lib/nav";
import { NAV_LABELS_AR, SHELL_STRINGS } from "@/lib/shellStrings";

/** A menu label in the console's language (lib/nav.ts keeps them in English). */
export function useNavLabel(): (en: string) => string {
  const { locale } = useLocale();
  return (en) => (locale === "ar" ? NAV_LABELS_AR[en] ?? en : en);
}

/* The merchant dashboard's row, class for class (its components/shell/SidebarNav.tsx):
   the theme draws the brand pill, the hover pane and the motion on these hooks. */
const ROW =
  "group/row relative flex items-center gap-[11px] rounded-[0.6875rem] text-sm font-medium transition-[background-color,color,scale] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100";
/** Side menu: 38px with a mouse, 44px under a finger. Folded to a rail (`data-rail` on the menu) only the icon is drawn. */
const ROW_RAIL = "zimos-menu-row h-9.5 px-3 pointer-coarse:h-11 group-data-rail/menu:justify-center group-data-rail/menu:px-0";
/** Phone menu: a 48px tile; a long Arabic label takes a second line instead of being cut. */
const ROW_SHEET = "zimos-menu-tile min-h-12 py-1.5 ps-3.5 pe-3";

export interface NavRowProps {
  item: NavItem;
  label: string;
  /** This row is where you are: the filled brand pill. */
  current?: boolean;
  /** `rail` — a line of the side menu. `sheet` — a tile of the phone menu. */
  variant?: "rail" | "sheet";
  onNavigate?: () => void;
}

/** One destination: icon and label. The same row draws the side menu and the phone menu. */
export function NavRow({ item, label, current = false, variant = "rail", onNavigate }: NavRowProps) {
  const sheet = variant === "sheet";
  const Icon = item.icon;
  return (
    <Link
      to={item.to}
      title={sheet ? undefined : label}
      aria-current={current ? "page" : undefined}
      onClick={onNavigate}
      data-slot="menu-row"
      className={cn(
        ROW,
        sheet ? ROW_SHEET : ROW_RAIL,
        current ? "bg-primary text-primary-foreground" : sheet ? "bg-paper-sunken text-ink" : "text-ink hover:bg-paper-sunken"
      )}
    >
      <Icon
        // The current row's glyph is drawn heavier, the way a filled one reads.
        strokeWidth={current ? 2.25 : 1.75}
        className={cn("shrink-0", sheet ? "size-5" : "size-[18px]", !current && "text-ink-soft group-hover/row:text-ink")}
        aria-hidden
      />
      <span className={cn("min-w-0 flex-1", sheet ? "line-clamp-2 leading-tight" : "truncate group-data-rail/menu:sr-only")}>{label}</span>
    </Link>
  );
}

/**
 * What stands where the merchant dashboard shows the store being worked on:
 * this is the platform console, and which environment it is. Not a control,
 * so it takes no pointer.
 */
export function ConsoleBadge({ size = "md", className }: { size?: "md" | "lg"; className?: string }) {
  const t = useT(SHELL_STRINGS);
  const large = size === "lg";
  return (
    <div
      className={cn(
        "zimos-store-switch pointer-events-none flex w-full items-center text-start",
        large
          ? "h-14 gap-3 rounded-[1.25rem] bg-paper-sunken ps-2 pe-3.5"
          : "h-11 gap-2.5 rounded-[0.875rem] bg-paper ps-1.5 pe-2.5 ring-1 ring-line group-data-rail/menu:justify-center group-data-rail/menu:px-0",
        className
      )}
    >
      <span
        aria-hidden
        className={cn(
          "zimos-store-tile flex shrink-0 items-center justify-center bg-primary font-semibold text-primary-foreground!",
          large ? "size-10 rounded-[0.75rem]" : "size-8 rounded-[0.625rem]"
        )}
      >
        <ShieldCheck className={large ? "size-5" : "size-[18px]"} />
      </span>
      <span className={cn("min-w-0 flex-1 truncate font-semibold text-ink group-data-rail/menu:sr-only", large ? "text-[15px]" : "text-sm")}>{t.platformAdmin}</span>
    </div>
  );
}

/**
 * The side menu's contents: the ZIMOS logo, the console's badge, the groups of
 * lib/nav.ts as this account sees them — each always open under its heading
 * and a hairline — and the account at the foot. Folded to a rail (`data-rail`
 * on the menu, AdminLayout) the same markup shows icons only.
 */
export function SidebarNav() {
  const groups = useVisibleNav();
  const location = useLocation();
  const t = useT(SHELL_STRINGS);
  const label = useNavLabel();
  const activeTo = findNavItem(location.pathname)?.to;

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
      <div className="shrink-0 px-2.5 pt-3">
        <Link
          to="/"
          className="flex h-10 items-center rounded-xl px-3 transition-opacity group-data-rail/menu:justify-center group-data-rail/menu:px-0 hover:opacity-80 motion-reduce:transition-none"
          aria-label={t.platformAdmin}
        >
          <span className="group-data-rail/menu:hidden">
            <ZimosLogo height={22} />
          </span>
          <span className="hidden group-data-rail/menu:block">
            <ZimosMark size={28} />
          </span>
        </Link>
        <ConsoleBadge className="mt-1.5" />
      </div>

      <nav aria-label={t.mainNav} className="mt-1 flex min-h-0 flex-1 flex-col">
        {/* No scrollbar is drawn (it would take a strip off the rows on Windows);
            the list fades out at both ends instead. */}
        <div
          ref={scrollRef}
          className="zimos-menu-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-2.5 pt-2.5 pb-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {groups.map((group, index) => {
            const heading = group.label ? label(group.label) : null;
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
                <div className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <NavRow key={item.to} item={item} label={label(item.label)} current={item.to === activeTo} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </nav>

      <SidebarAccount />
    </>
  );
}
