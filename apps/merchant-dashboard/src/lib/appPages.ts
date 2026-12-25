import { APPS_ENABLED } from "@/lib/features";

/**
 * The features of Zimos a store can add and remove (pages/apps), each with the
 * pages it owns. While the library is on those pages are opened from it, not
 * from the menus and tabs they had (featureAppOf). A removed feature's pages
 * still open from the search and from a link, and nothing in them is deleted.
 * The ids are the server's (backend modules/apps FEATURE_APPS).
 */
export const FEATURE_APP_PAGES = {
  pos: ["/pos"],
  digital: ["/digital"],
  courses: ["/courses"],
  "shoppable-images": ["/shoppable-images"],
  blog: ["/blog"],
  reviews: ["/reviews"],
  questions: ["/questions"],
  "size-charts": ["/size-charts"],
  "stock-locations": ["/stock-locations", "/stock-transfers"],
  bundles: ["/offers/bundles"],
  combos: ["/offers/combos"],
  "cart-rewards": ["/offers/cart-rewards"],
  "order-bumps": ["/offers/order-bumps"],
  upsells: ["/offers/upsells"],
  "cross-sell": ["/offers/cross-sell"],
  "exit-popup": ["/offers/exit-popup"],
  "social-proof": ["/offers/social-proof"],
  newsletter: ["/offers/newsletter"],
  "referral-links": ["/offers/referrals"],
  "product-feed": ["/offers/feed"],
  "gift-cards": ["/gift-cards"],
  // Whichever of the four programmes the menu's entry opens on (lib/navigation REWARDS_PAGES).
  loyalty: ["/loyalty", "/loyalty/vip", "/loyalty/referrals", "/store-credit"],
  returns: ["/returns"],
  disputes: ["/disputes"],
  settlements: ["/settlements"],
  automations: ["/automations"],
  "email-campaigns": ["/marketing/email-campaigns"],
  "ai-studio": ["/ai"],
  visitors: ["/analytics/visitors"],
  profit: ["/profit"],
  "ad-spend": ["/ads"],
} as const satisfies Record<string, readonly string[]>;

export type FeatureAppId = keyof typeof FEATURE_APP_PAGES;

const PAGE_APPS = Object.entries(FEATURE_APP_PAGES).flatMap(([id, pages]) => pages.map((page) => [page, id as FeatureAppId] as const));

/**
 * The app a page belongs to, one of its own pages or anything under them
 * (/size-charts/new): it is opened from the app library and from nowhere else
 * in the menus. None while the library is off (VITE_APPS_ENABLED).
 */
export function featureAppOf(path: string): FeatureAppId | undefined {
  if (!APPS_ENABLED) return undefined;
  return PAGE_APPS.find(([page]) => path === page || path.startsWith(`${page}/`))?.[1];
}

/**
 * Where the things that became apps are set up: the library while it is on,
 * the page that held them while it is off. Every link to one of them reads it
 * here, so none is left pointing at an emptied screen.
 */
export const SETUP_AT = APPS_ENABLED
  ? {
      offers: "/apps?type=sell",
      couriers: "/apps?type=shipping",
      pixels: "/apps?type=pixels",
      payments: "/apps?type=payments",
      whatsapp: "/apps/whatsapp",
      assistants: "/apps/claude",
    }
  : {
      offers: "/offers",
      couriers: "/shipping?tab=carriers",
      pixels: "/marketing",
      payments: "/payments",
      whatsapp: "/settings?tab=whatsapp",
      assistants: "/settings?tab=developers",
    };
