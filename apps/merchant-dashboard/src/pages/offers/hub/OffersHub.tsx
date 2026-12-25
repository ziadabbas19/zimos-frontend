import type { ReactNode } from "react";
import { cn } from "@store-builder/ui";
import { IconDiscounts, IconGiftCards, IconOffers, type IconComponent } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { APPS_ENABLED, GIFT_CARDS_ENABLED } from "@/lib/features";

const STRINGS = {
  en: {
    title: "Offers & discounts",
    tabs: "Offers and discounts sections",
    offers: "Offers",
    discounts: "Discount codes",
    giftCards: "Gift cards",
  },
  ar: {
    title: "العروض والخصومات",
    tabs: "أقسام العروض والخصومات",
    offers: "العروض",
    discounts: "رموز الخصم",
    giftCards: "بطاقات الهدايا",
  },
} satisfies Messages;

export type HubTab = "offers" | "discounts" | "giftCards";

const TABS: ReadonlyArray<{ key: HubTab; to: string; icon: IconComponent }> = [
  { key: "offers", to: "/offers", icon: IconOffers },
  { key: "discounts", to: "/discounts", icon: IconDiscounts },
  // Gift cards only while the feature is switched on (lib/features): off, the tab opened the home page.
  ...(GIFT_CARDS_ENABLED ? [{ key: "giftCards" as const, to: "/gift-cards", icon: IconGiftCards }] : []),
];

interface OffersHubProps {
  /** The tab this page is. */
  tab: HubTab;
  /** Header actions of this tab (a tools button). */
  actions?: ReactNode;
  /** The tab's one creation action: in the header from md up, above the dock on a phone. */
  primaryAction?: ReactNode;
  children: ReactNode;
}

/**
 * The one frame of «العروض والخصومات»: the header and a row of tabs —
 * offers, discount codes, and gift cards while they are switched on. Each tab is a LINK to its own address
 * (/offers, /discounts, /gift-cards), so every tab is a real page: it can be
 * bookmarked, opened in a new tab, and Back returns to the tab before it. The
 * pages render this frame with their own content inside.
 *
 * The row is a track of equal segments on a phone (each 44px tall) and
 * hugs its labels from sm up. Material — the track, the brand fill of the
 * current tab, its slide between pages — is in glass/offers.css; without the
 * glass layer it is a sunken track with a solid brand pill.
 *
 * While the app library is on (lib/features) the offers and the gift cards are
 * apps, so there is nothing to go between: each page has its own name and no row.
 */
export function OffersHub({ tab, actions, primaryAction, children }: OffersHubProps) {
  const t = useT(STRINGS);
  return (
    <div className="max-w-6xl">
      <PageHeader title={APPS_ENABLED ? t[tab] : t.title} actions={actions} primaryAction={primaryAction} />
      {!APPS_ENABLED && <nav
        aria-label={t.tabs}
        data-slot="hub-tabs"
        className="zimos-hub-tabs -mt-2 mb-4 grid w-full grid-flow-col auto-cols-fr gap-1 rounded-xl bg-paper-sunken p-1 ring-1 ring-line sm:inline-grid sm:w-auto"
      >
        {TABS.map(({ key, to, icon: TabIcon }) => {
          const current = key === tab;
          return (
            <ViewLink
              key={key}
              to={to}
              aria-current={current ? "page" : undefined}
              className={cn(
                "zimos-hub-tab inline-flex h-11 min-w-0 items-center justify-center gap-2 rounded-[0.5625rem] px-3 text-[13.5px] font-semibold whitespace-nowrap select-none sm:h-9.5 sm:px-5 pointer-coarse:h-11",
                "transition-[scale,background-color,color] duration-[var(--dur-fade)] ease-[var(--ease-out)] motion-reduce:transition-none",
                "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.97] motion-reduce:active:scale-100",
                current
                  ? "bg-primary text-primary-foreground forced-colors:bg-[color:Highlight] forced-colors:text-[color:HighlightText]"
                  : "text-ink-soft hover:bg-paper-raised hover:text-ink"
              )}
            >
              <TabIcon className="size-4 shrink-0 max-[26rem]:hidden" aria-hidden />
              <span className="min-w-0 truncate">{t[key]}</span>
            </ViewLink>
          );
        })}
      </nav>}
      {children}
    </div>
  );
}
