import type { PlanFeatureKey } from "@/lib/plans";
import type { OrderLine } from "@/lib/sample-store";
import type { StoreKind } from "@/lib/store-shots";

/**
 * The shape every locale dictionary must satisfy.
 *
 * Both `dictionaries/ar.ts` and `dictionaries/en.ts` are typed as
 * `Dictionary`, so adding a key in one language forces a translation in the
 * other. Keep this limited to copy that is actually on screen.
 *
 * Copy rules (ZIMOS brand): no invented metrics, customer counts, ratings,
 * testimonials or prices. Illustrations use generic UI labels only.
 *
 * A line with `**words**` in it has them drawn in the page's blue
 * (components/keyed.tsx): one mark to a line, two at most.
 */

export interface Dictionary {
  meta: {
    /** Document <title>. */
    title: string;
    /** Meta description. */
    description: string;
  };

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
    /** The home page's sections, in the header's order. */
    templates: string;
    benefits: string;
    howItWorks: string;
    integrations: string;
    pricing: string;
    faq: string;
    /** Visible label of the footer's language switcher — the name of the OTHER language. */
    switchLanguage: string;
    switchLanguageAria: string;
    /** Accessible name of the AR | EN switch in the header. */
    languageLabel: string;
    /** Beside the theme switch in the phone menu. */
    themeLabel: string;
    switchToDark: string;
    switchToLight: string;
    openMenu: string;
    closeMenu: string;
    /** Auth actions — link out to the dashboard. */
    signIn: string;
    startFree: string;
  };

  hero: {
    /** The title: these lines in white, then `accent` in the logo's light blue. */
    lines: string[];
    accent: string;
    body: string;
    primaryCta: string;
    secondaryCta: string;
    /** Under the buttons, each with a tick. */
    ticks: [string, string, string];
    imageAlt: string;
    caption: string;
    /** The objects around the hero (components/hero-scene.tsx): decoration, hidden from screen readers. */
    scene: HeroScene;
  };

  /** The stores: every template of the library as a whole store, to open and look through. */
  templates: {
    kicker: string;
    heading: string;
    intro: string;
    /** "Template {n}", on the credits page. */
    templateLabel: string;
    /** The kinds the gallery filters by (lib/store-shots.ts STORE_KINDS), and "all". */
    kinds: Record<StoreKind | "all", string>;
    /** What each store sells, by look number ("01" …): its name on its card. */
    names: Record<string, string>;
    /** On a merchant's own store (lib/store-shots.ts LIVE_STORES), and the way to it from the viewer. */
    liveBadge: string;
    visit: string;
    /** Accessible name of the row of kinds. */
    pickLabel: string;
    /** On each card: opens the store large, to look through (the viewer). */
    view: string;
    /** "Show all {n} stores". */
    showAll: string;
    /** The viewer: its accessible name, its two devices, its arrows, its close button, the way in from it, and how to look through the page. */
    viewerLabel: string;
    onComputer: string;
    onPhone: string;
    previous: string;
    next: string;
    close: string;
    useTemplate: string;
    scrollHint: string;
    cta: string;
    caption: string;
  };

  /** The strip of platforms under the hero; their names are not translated. */
  integrations: {
    label: string;
    note: string;
    /** Beside InstaPay's mark: it is a manual transfer, not a connection. */
    manualTransfer: string;
    /** In place of the shipping companies' marks, which the site does not name. */
    shippingCompanies: string;
    /** In place of the payment gateways' marks, which the site does not name. */
    paymentGateways: string;
  };

  /** A small store to try: its name, its colour and its layout, then the last step of an order in it. */
  lab: {
    kicker: string;
    heading: string;
    intro: string;
    nameLabel: string;
    /** The store's name until the visitor types one. */
    namePlaceholder: string;
    colourLabel: string;
    colours: Record<ShopColour, string>;
    flip: string;
    badge: string;
    product: string;
    productAlt: string;
    /** Turns the store into its checkout. */
    buy: string;
    note: string;
    pay: {
      heading: string;
      listLabel: string;
      methods: Record<PayMethod, { title: string; tag: string; body: string; due: string }>;
      /** Turns the checkout back into the store. */
      back: string;
      note: string;
    };
  };

  /**
   * "From the ad to the profit": five steps, each with a drawing of its
   * screen, then the order's sum. Every figure is lib/sample-store.ts's, put
   * where a line has {braces}.
   */
  journey: {
    kicker: string;
    heading: string;
    intro: string;
    steps: [JourneyStep, JourneyStep, JourneyStep, JourneyStep, JourneyStep];
    /** The drawings' words: generic interface labels and an example's figures. */
    demo: {
      sponsored: string;
      storeName: string;
      /** "{price}" */
      adText: string;
      shopNow: string;
      product: string;
      fields: [string, string, string];
      /** "{now}", "{was}" */
      bump: string;
      orderNow: string;
      queue: string;
      /** The queue's three counts: new, confirmed, later. */
      counts: [Amount, Amount, Amount];
      orderNumber: string;
      risk: string;
      confirmed: string;
      refused: string;
      later: string;
      /** The orders waiting under the one on the call. */
      nextOrders: [QueuedOrder, QueuedOrder, QueuedOrder];
      shipment: string;
      courier: Amount;
      collect: string;
      deliverTo: Amount;
      tracking: string;
      statuses: [string, string, string];
      /** When each status came, under it. */
      statusTimes: [string, string, string];
      profitTitle: string;
      /** Under the week's chart: how the week compares. */
      week: Amount;
    };
    /** The order's sum, under the steps and on the phone's last screen. */
    sum: { label: string; lines: Record<OrderLine, string> };
    /** The same order refused at the door, and what that costs. */
    back: { title: string; body: string; result: string };
    /** Under the drawings: they are an illustration. */
    note: string;
  };

  /** Real screens of the dashboard, one at a time. */
  dashboard: {
    kicker: string;
    heading: string;
    intro: string;
    tabs: [ShotTab, ShotTab, ShotTab, ShotTab];
    previous: string;
    next: string;
  };

  /** What a store is joined to: six tools with an example of each, then the store run from a chat. */
  connect: {
    kicker: string;
    heading: string;
    intro: string;
    toolsLabel: string;
    exampleLabel: string;
    tools: [ConnectedTool, ConnectedTool, ConnectedTool, ConnectedTool, ConnectedTool, ConnectedTool];
    assistant: {
      heading: string;
      intro: string;
      /** "{plans}": the plans that have it, read from the API. */
      onPlans: string;
      tasksLabel: string;
      /** `ask` may hold a figure of lib/sample-store.ts: "{case}", "{now}", "{was}". */
      tasks: Record<AssistantTask, { title: string; body: string; ask: string; reply: string }>;
      /** What a request left in the store, drawn under its answer. */
      drawn: {
        case: string;
        colours: string;
        charger: string;
        draft: string;
        home: string;
        sections: [string, string, string];
        orders: string;
        total: string;
        profit: string;
      };
      facts: [string, string, string];
    };
  };

  /** Three steps to a live store. */
  start: {
    kicker: string;
    heading: string;
    steps: [TrustPoint, TrustPoint, TrustPoint];
    cta: string;
  };

  /** Under the home page's plans: whose data it is, and who opens what. */
  trust: {
    points: [TrustPoint, TrustPoint, TrustPoint, TrustPoint];
  };

  /** Plans and prices come from the API (GET /plans/public); these are the words around them. */
  pricing: {
    kicker: string;
    heading: string;
    intro: string;
    pageTitle: string;
    pageDescription: string;
    pageHeading: string;
    pageIntro: string;
    billingCycle: string;
    monthly: string;
    yearly: string;
    /**
     * After "Yearly" on the switch, only while yearly saves on some plan. No
     * number: what a plan saves is worked out from its prices
     * (@store-builder/ui/plan-pricing), under its yearly price.
     */
    yearlySave: string;
    perMonth: string;
    perYear: string;
    /** Under a monthly price, muted. */
    billedMonthly: string;
    /** Read before the struck-out twelve monthly payments under a yearly price (screen readers only). */
    fullYearLabel: string;
    /** "{price}": the yearly price over twelve months, under it. */
    perMonthEquivalent: string;
    free: string;
    /** "{days}" */
    trial: string;
    noTrial: string;
    stores: string;
    funnels: string;
    orders: string;
    unlimited: string;
    cta: string;
    ctaYearly: string;
    /** The badge on the middle of three plans (the home page and the pricing page). */
    mostPopular: string;
    seeAll: string;
    comingSoon: string;
    comingSoonBody: string;
    comingSoonCta: string;
    /** Followed by the refund policy link. */
    paymentNote: string;
    refundLink: string;
    features: Record<PlanFeatureKey, string>;
    /** On a phone, under a plan's first six features: "{n}" more. */
    moreFeatures: string;
    /**
     * The pay-per-order card and its questions, shown only while the API
     * sends that plan (lib/plans `payPerOrder`). Every number in them — the
     * fee, the free orders — comes from the plan.
     */
    payPerOrder: {
      /** The pill above the plan's name. */
      badge: string;
      tagline: string;
      /** The home page's wide card: what the plan is, as its title (its name, from the API, is the pill above). */
      title: string;
      /** After the fee, like perMonth. */
      perOrder: string;
      /** "{orders}" (lib/format formatOrderCount). */
      freeOrders: string;
      /** One of the three, as the API says the fee is taken (lib/plan-offer feeTiming). */
      feeTaken: Record<"confirmation" | "arrival" | "placement", string>;
      noExpiry: string;
      topUp: string;
      cta: string;
      /** Under the button: where the plan is chosen after sign-up. */
      howToChoose: string;
      /** The page's intro while the card is shown, in place of pageIntro. */
      pageIntro: string;
      faq: {
        kicker: string;
        heading: string;
        afterFreeQuestion: string;
        /** "{orders}", "{fee}" */
        afterFreeAnswer: string;
        whenQuestion: string;
        whenTaken: Record<"confirmation" | "arrival" | "placement", string>;
        expiryQuestion: string;
        expiryAnswer: string;
        chooseQuestion: string;
        chooseAnswer: string;
      };
    };
  };

  /** What the service is and what is sold — said plainly on the pricing page. */
  service: {
    kicker: string;
    heading: string;
    body: string;
    /** `body` while the pricing page shows the pay-per-order plan. */
    bodyWithPayPerOrder: string;
    /** A point's `withPayPerOrder` replaces its body while that plan is shown. */
    points: [TrustPoint, TrustPoint, TrustPoint, TrustPoint];
  };

  /** Shared by the policy and contact pages. */
  legal: {
    /** "{date}" */
    lastUpdated: string;
    contactHeading: string;
    email: string;
    hours: string;
    entityHeading: string;
    legalName: string;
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

  faq: {
    kicker: string;
    heading: string;
    /** Under the heading, linking to the contact page. */
    contactLink: string;
    items: FaqItem[];
  };

  /** The navy closing band. */
  finalCta: {
    heading: string;
    body: string;
    primaryCta: string;
    /** The sign-in link beside the button. */
    secondaryCta: string;
  };

  footer: {
    navLabel: string;
    /** `#anchor` for a home-page section, `/path` for a page (the locale is prefixed at render). */
    links: { label: string; href: string }[];
    rights: string;
    languageLabel: string;
    taxRegistration: string;
  };
}

/** A line of a sum: what it is, and its figure as written ("−310"). */
export interface Amount {
  label: string;
  value: string;
}

/** An order in the journey's confirmation queue: its number, its product and its total, as written. */
export interface QueuedOrder {
  number: string;
  item: string;
  total: string;
}

/** The buttons' colours in the small store to try (components/store-lab.tsx). */
export const SHOP_COLOURS = ["berry", "blue", "green", "navy"] as const;
export type ShopColour = (typeof SHOP_COLOURS)[number];

/** The ways a customer can pay it, in the order shown. */
export const PAY_METHODS = ["cash", "card", "instapay", "wallet"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

/** What to ask an assistant for (components/ask-store.tsx), in the order shown. */
export const ASSISTANT_TASKS = ["add", "price", "page", "sales"] as const;
export type AssistantTask = (typeof ASSISTANT_TASKS)[number];

export interface JourneyStep {
  id: "ad" | "order" | "confirm" | "ship" | "profit";
  /** When it happens, over its title. */
  label: string;
  title: string;
  body: string;
  /** What it does to the order's money. */
  money: string;
}

export interface ShotTab {
  /** The capture in public/product: `{id}-desk-{locale}-{theme}-….webp`. */
  id: "orders" | "home" | "editor" | "analytics";
  label: string;
  /** What the screen is for, and one line about it, under the frame. */
  title: string;
  blurb: string;
  alt: string;
}

export interface ConnectedTool {
  /** The tool's own name, not translated, and its mark in public/integrations. */
  name: string;
  mark: string;
  title: string;
  body: string;
  /** Three steps of an example, one leading to the next. */
  example: [string, string, string];
}

export interface TrustPoint {
  title: string;
  body: string;
  /** The service section's body for this point while the pay-per-order plan is shown. */
  withPayPerOrder?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
  /** Where the answer is told in full: a page, or a section of the home page. */
  link?: { label: string; href: string };
}

/**
 * What the hero's objects say (components/hero-scene.tsx): each object's
 * word when it is tapped (`pops`), its hint under the pointer (`tips`), the
 * words drawn on a few of them, and the small tally of what was tapped.
 * Amounts are illustration, written the way the rest of the page writes them.
 */
export interface HeroScene {
  /** Until the first tap. */
  hint: string;
  pops: Record<HeroScenePop, string>;
  tips: Record<HeroSceneTip, string>;
  /** On the coins. */
  coin: string;
  /** On the two price tags. */
  tags: [string, string];
  /** In the chat bubble. */
  chat: { title: string; detail: string };
  /** The tally: its heading, the words after its two counts, and the amount's currency before or after it. */
  stat: { today: string; orders: string; reviews: string; before: string; after: string };
}

export type HeroScenePop =
  | "order1"
  | "order2"
  | "order3"
  | "order4"
  | "profit1"
  | "profit2"
  | "profit3"
  | "tag1"
  | "tag2"
  | "bag"
  | "ok"
  | "rocket"
  | "bell"
  | "chat"
  | "review"
  | "truck";

export type HeroSceneTip = "box" | "profit" | "discount" | "price" | "cart" | "confirm" | "publish" | "notifications" | "message" | "reviews" | "ship";
