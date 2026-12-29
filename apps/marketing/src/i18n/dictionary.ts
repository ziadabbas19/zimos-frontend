import type { PlanFeatureKey } from "@/lib/plans";

/**
 * The words more than one page shows: the menu, the footer, the plans, what
 * the service is, the policy pages' labels and the credits page. The home
 * page's own words are in content/home, the features page's in
 * content/features, the policies' in content/policies.json.
 *
 * Both `dictionaries/ar.ts` and `dictionaries/en.ts` are typed as
 * `Dictionary`, so adding a key in one language forces a translation in the
 * other. Keep this limited to copy that is actually on screen.
 *
 * Copy rules (ZIMOS brand): no invented metrics, customer counts, ratings,
 * testimonials or prices.
 */
export interface Dictionary {
  /** Approved brand phrases, localized. `*Latin` is the English original, shown
   *  as a small secondary line in Arabic; `null` where the main line already is it. */
  brand: {
    name: string;
    limits: string;
    limitsLatin: string | null;
    loop: string;
    loopLatin: string | null;
    tomorrow: string;
  };

  nav: {
    /** Visually hidden skip link, first focusable element. */
    skipToContent: string;
    /** Accessible name of the logo link. */
    homeAria: string;
    /** Accessible name of the primary <nav>. */
    primaryLabel: string;
    /** The links, in the header's order. */
    platform: string;
    templates: string;
    integrations: string;
    features: string;
    pricing: string;
    /** The name of the OTHER language, on the language switches. */
    switchLanguage: string;
    switchLanguageAria: string;
    /** Accessible name of the AR | EN switch in the header's sheet. */
    languageLabel: string;
    /** Beside the theme switch in the header's sheet. */
    themeLabel: string;
    switchToDark: string;
    switchToLight: string;
    openMenu: string;
    closeMenu: string;
    /** Auth actions — link out to the dashboard. */
    signIn: string;
    createStore: string;
  };

  /** Plans and prices come from the API (GET /plans/public); these are the words around them. */
  pricing: {
    pageTitle: string;
    pageDescription: string;
    pageHeading: string;
    /** `pageIntroPerOrder` in its place while the pay-per-order plan is on offer. */
    pageIntro: string;
    pageIntroPerOrder: string;
    billingCycle: string;
    monthly: string;
    yearly: string;
    /** After "Yearly" on the switch, when a year costs the same number of months on every plan. "{months}": lib/format formatMonths. */
    yearlyMonths: string;
    /** In its place when the plans differ, and only while yearly saves on one of them. "{amount}": the most it saves. */
    yearlySave: string;
    perMonth: string;
    perYear: string;
    /** Under a monthly price: what a whole year costs. "{year}" */
    orYearly: string;
    /** Under a yearly price. "{month}": it over twelve months, rounded. */
    yearlyMonth: string;
    /** "{amount}": twelve monthly payments less the yearly price. */
    yearlySaving: string;
    free: string;
    /** "{days}": only when the console gives a plan a trial. */
    trial: string;
    /**
     * Whom a plan suits, worked out from the plan itself (plan-cards.tsx
     * suitsWhom): no team accounts, team accounts, or no limit on stores.
     */
    suits: Record<"solo" | "team" | "group", string>;
    orders: string;
    /** Counted as they are made, each month from none. */
    funnels: string;
    /** How many one account may own: each is paid for by itself, and `storesNote` says so while a plan allows several. */
    stores: string;
    storesNote: string;
    unlimited: string;
    /** Above a plan's features. "{plan}": the plan before it, when it holds all of that one's features. */
    includes: string;
    includesMore: string;
    /** On a phone, the button that opens a plan (plan-fold.tsx). "{plan}" */
    details: string;
    /** "{plan}" */
    cta: string;
    /** What no plan leaves out (the API gates none of these), before the features of a plan that lists its own in full. */
    everyPlan: string[];
    /** Every key a plan can hold; one the site has no name for is left out of the page. */
    features: Record<PlanFeatureKey, string>;
    /** Under a feature whose name alone does not say what it is. */
    featureNotes: Partial<Record<PlanFeatureKey, string>>;
    /** Beside a thing only some plans have (components/plan-tag.tsx). "{plans}": their names. */
    onPlans: string;
    /** The table of the plans side by side. */
    compare: {
      heading: string;
      line: string;
      monthPrice: string;
      yearPrice: string;
      yes: string;
      no: string;
    };
    /** How the subscription is paid; followed by the refund policy link. */
    payment: string;
    refundLink: string;
    seeAll: string;
    comingSoon: string;
    comingSoonBody: string;
    comingSoonCta: string;
    /**
     * The pay-per-order plan, shown only while the API sends it (lib/plans
     * `payPerOrder`). Every number in it — the fee, the free orders — comes
     * from the plan.
     */
    payPerOrder: {
      /** Its name, as the dashboard writes it in each language. */
      name: string;
      lead: string;
      perOrder: string;
      /** "{orders}" (lib/format formatOrderCount). */
      freeOrders: string;
      /** How it works, in three steps; the second one's words follow when the fee is taken (lib/plan-offer feeTiming). */
      stepsLabel: string;
      /** "{least}": the smallest top-up (lib/plan-offer LEAST_TOP_UP). */
      topUp: { title: string; body: string };
      charge: { title: string; body: Record<FeeTiming, string> };
      empty: { title: string; body: string };
      /** "{n}", "{plan}": up to how many orders a month it costs less than the cheapest plan. */
      under: string;
      cta: string;
      /** Under the button: where the plan is chosen after sign-up. */
      howToChoose: string;
      /** Its cost beside the plans', for a number of orders a month. */
      cost: {
        heading: string;
        /** The slider's name. */
        orders: string;
        /** Accessible name of the bars. */
        barsLabel: string;
        note: string;
      };
      faq: {
        heading: string;
        afterFreeQuestion: string;
        /** "{orders}", "{fee}" */
        afterFreeAnswer: string;
        whenQuestion: string;
        whenTaken: Record<FeeTiming, string>;
        expiryQuestion: string;
        expiryAnswer: string;
        chooseQuestion: string;
        chooseAnswer: string;
      };
    };
  };

  /** What the service is and what is sold — said plainly on the pricing page. */
  service: {
    heading: string;
    body: string;
    /** `body` while the pricing page shows the pay-per-order plan. */
    bodyWithPayPerOrder: string;
    /** A point's `withPayPerOrder` replaces its body while that plan is shown. */
    points: [ServicePoint, ServicePoint, ServicePoint, ServicePoint];
  };

  /** Shared by the policy and contact pages. */
  legal: {
    /** "{date}" */
    lastUpdated: string;
    contactHeading: string;
    email: string;
    phone: string;
    address: string;
    hours: string;
    entityHeading: string;
    legalName: string;
    registration: string;
    taxRegistration: string;
    relatedHeading: string;
    /** Above the social accounts on the contact page. */
    socialHeading: string;
  };

  /** The credits page (/credits), linked from the footer. */
  credits: {
    title: string;
    description: string;
    intro: string;
    templatesHeading: string;
    /** Before the list of the designs' credits (lib/store-shots.ts SHOT_CREDITS). */
    templatesLead: string;
    resourcesHeading: string;
  };

  footer: {
    navLabel: string;
    /** `#section` of the home page, `/path` of a page (the language is prefixed at render), or a whole address. */
    groups: { title: string; links: { label: string; href: string }[] }[];
    rights: string;
    registration: string;
    taxRegistration: string;
  };
}

/** When the pay-per-order fee is taken (lib/plan-offer feeTiming). */
export type FeeTiming = "confirmation" | "arrival" | "placement";

export interface ServicePoint {
  title: string;
  body: string;
  /** The body for this point while the pay-per-order plan is shown. */
  withPayPerOrder?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  /** After the answer; `/path` is prefixed with the page's language. */
  link?: { label: string; href: string };
}
