import type { RoleArea, RoleId } from "@/lib/team-roles";

/**
 * The words of the features page (/features), which only that Server
 * Component reads.
 *
 * Source: the owner's list of what a merchant gets (2026-10-28), each line
 * checked against the code (2026-12-27) and written the way the home page is:
 * English first, then standard Arabic without diacritics. Not on this page:
 * brand names of shipping companies or payment gateways, prices, AI or
 * "smart", Shopify, device notifications, total counts of features, numbers
 * that read as a plan's limit (the page does not tell plans apart), and what
 * the list marks as not built (features.test.ts checks the words).
 */

/**
 * The subjects, in page order: the store and what it sells, then its orders,
 * then what grows and measures them. Each id is its anchor (`/features#orders`).
 */
export const FEATURE_SECTION_IDS = [
  "store",
  "products",
  "orders",
  "shipping",
  "payments",
  "fraud",
  "customers",
  "marketing",
  "reports",
  "notifications",
  "team",
  "developers",
] as const;

export type FeatureSectionId = (typeof FEATURE_SECTION_IDS)[number];

export interface FeatureItem {
  title: string;
  body: string;
  /** Other words a merchant types for it, for the search only: never shown. */
  also?: string;
}

export interface FeatureSection {
  /** Short, in the list of subjects; the phone's menu shows the title. */
  label: string;
  title: string;
  /** One line under the title. */
  intro: string;
  items: FeatureItem[];
  /** What the subject's screen shows, for the subjects that have one (components/feature-section.tsx). */
  shot?: string;
}

export interface FeaturesCopy {
  meta: {
    title: string;
    description: string;
  };

  hero: {
    heading: string;
    body: string;
    /** To the pricing page, which says what each plan includes. */
    plansLink: string;
  };

  /** The way through the page: the subjects, and the search over their features. */
  bar: {
    navLabel: string;
    /** The phone menu's name. */
    jumpLabel: string;
    searchLabel: string;
    searchPlaceholder: string;
    /** The phone's search button, which opens the field in place of the menu. */
    openSearch: string;
    empty: string;
    /** Empties the field (and closes it on a phone). */
    clearSearch: string;
  };

  sections: Record<FeatureSectionId, FeatureSection>;

  /** The first of the team's features: the ready roles and what each one opens (lib/team-roles.ts). */
  roles: {
    title: string;
    names: Record<RoleId, string>;
    areas: Record<RoleArea, string>;
    /** Between two areas. */
    and: string;
    /** In their place for the role that opens them all. */
    everything: string;
    /** As FeatureItem.also. */
    also?: string;
  };

  /** Under each screen: whose figures these are. */
  shotNote: Record<"live" | "sample", string>;
}
