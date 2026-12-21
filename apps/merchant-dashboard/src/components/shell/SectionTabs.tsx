import { useLocation } from "react-router-dom";
import { cn } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { useWorkspace } from "@/context/WorkspaceContext";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { NAV_LABELS, findNavItem, isNavItemVisible, navFamily } from "@/lib/navigation";
import { usePlanFeatures } from "@/lib/usePlanFeatures";

const STRINGS = {
  en: { label: "{name}: pages" },
  ar: { label: "صفحات {name}" },
} satisfies Messages;

/** Offers, discount codes and gift cards draw their own row of tabs under their title (pages/offers/hub/OffersHub.tsx). */
const OWN_TABS = "/offers";

/**
 * Screens of one kind, one press apart, over the page: products, digital
 * products and courses; profit and ad spend; the reports. They share one row
 * of the side menu (lib/navigation.ts `under`). Shown on the screens
 * themselves, not on what is opened from them (one product, one order).
 */
export function SectionTabs() {
  const t = useT(STRINGS);
  const labels = useT(NAV_LABELS);
  const { pathname } = useLocation();
  const { currentWorkspace } = useWorkspace();
  const plan = usePlanFeatures();
  const here = findNavItem(pathname);
  if (!here || here.to !== pathname || (here.under ?? here.to) === OWN_TABS) return null;
  const tabs = navFamily(here).filter((item) => isNavItemVisible(item, currentWorkspace?.permissions) && !(item.plan && plan.gated(item.plan)));
  if (tabs.length < 2) return null;

  return (
    <nav aria-label={fmt(t.label, { name: labels[tabs[0].key] })} data-slot="section-tabs" className="mb-5 w-full max-w-7xl">
      {/* One line that slides under a finger on a phone; it wraps where there is room. */}
      <ul className="flex w-max max-w-full gap-1 overflow-x-auto rounded-xl bg-paper-sunken p-1 [scrollbar-width:none] md:flex-wrap [&::-webkit-scrollbar]:hidden">
        {tabs.map((item) => {
          const current = item === here;
          return (
            <li key={item.to} className="shrink-0">
              <ViewLink
                to={item.to}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center rounded-[0.5625rem] px-3.5 text-[13.5px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:h-11",
                  current ? "bg-paper-raised text-ink shadow-[0_1px_3px_rgb(15_23_42/0.12)]" : "text-ink-soft hover:text-ink"
                )}
              >
                {labels[item.key]}
              </ViewLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
