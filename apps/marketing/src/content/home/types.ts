import type { FeatureSectionId } from "@/content/features";
import type { PlanFeatureKey } from "@/lib/plan-offer";
import type { MonthLine, OrderLine } from "@/lib/sample-store";
import type { HERO_STORES, StoreKind } from "@/lib/store-shots";

/**
 * Every word of the home page, section by section in the order the page shows
 * them: `en.ts` is written first and `ar.ts` says the same in standard Arabic.
 * A title, a line or a button changes there; no component holds a sentence of
 * its own, and none counts on a text's length. In a lead or a body,
 * `**words**` are the ones to read first (components/keyed.tsx).
 *
 * Kept outside: the menu, the footer and the plans' words, which other pages
 * show too (i18n/dictionaries), the prices (the API), and the figures of the
 * sample store (lib/sample-store.ts), which fill the {braces} here.
 *
 * What may be said (i18n/home-copy.test.tsx checks what a test can): only what
 * the platform does today; no customer counts, no ratings, and a customer's
 * story only once that customer agrees to it (`stories`); no shipping company
 * or payment gateway by name. A thing only some plans have carries its key
 * (`plan`), and the page writes those plans' names beside it from the API.
 */
export interface HomeCopy {
  meta: {
    title: string;
    description: string;
  };

  hero: {
    /** The page's title in its two lines: what you make, and what it works with. */
    title: [string, string];
    body: string;
    primaryCta: string;
    secondaryCta: string;
    /**
     * Under the buttons: what costs nothing, then the words around the lowest
     * monthly price and the fee of one order on pay per order, each drawn
     * large. Which of the two show follows the offer the API sends: both, the
     * price alone, or neither when it can't be reached.
     */
    terms: { free: string; from: string; month: string; or: string; order: string };
    /** The threads under the words: what comes in, and what leaves the mark. */
    flow: { from: string; to: string };
    /** The stores to see under the words, by look: each trade in a word, so they all stand in one line. */
    stagesLabel: string;
    stages: Record<(typeof HERO_STORES)[number], string>;
    /** "{store}": the one shown, by its template's name. */
    deskAlt: string;
    phoneAlt: string;
  };

  /** The product tour: a merchant's own screens, each with three places numbered on it. */
  tour: {
    heading: string;
    lead: string;
    tabsLabel: string;
    /** Under the three points, for whoever has not tried them. */
    hint: string;
    /** Back from a place drawn close to the whole screen. */
    whole: string;
    screens: Record<TourScreen, TourText>;
    link: string;
  };

  templates: {
    heading: string;
    lead: string;
    kindsLabel: string;
    kinds: Record<StoreKind | "all", string>;
    /** What each store sells, by look number: its name. */
    names: Record<string, string>;
    /** On a merchant's own store (lib/store-shots.ts LIVE_STORES): what says it is open, and the way to it. */
    liveBadge: string;
    visit: string;
    /** In the viewer, on a look ZIMOS designed itself; "Template {n}" on the others (and on the credits page). */
    ownBadge: string;
    templateLabel: string;
    view: string;
    showAll: string;
    viewerLabel: string;
    onComputer: string;
    onPhone: string;
    previous: string;
    next: string;
    close: string;
    scrollHint: string;
    cta: string;
    note: string;
  };

  /** A small store to try a name and a colour on, there and then. */
  lab: {
    heading: string;
    lead: string;
    nameLabel: string;
    /** The sample store's name, shown until another is typed. */
    namePlaceholder: string;
    colourLabel: string;
    colours: Record<ShopColour, string>;
    flip: string;
    badge: string;
    product: string;
    productAlt: string;
    buy: string;
    note: string;
  };

  /** The end of that store's order, paid each way a store can take. */
  payments: {
    heading: string;
    lead: string;
    listLabel: string;
    /** `tag`: how the money is taken. `due`: over the amount, in the order's summary. */
    methods: Record<PayMethod, Titled & { tag: string; due: string }>;
    summary: string;
    note: string;
  };

  /** From an account to a live store: what each step asks for, and which one is paid for. */
  start: {
    heading: string;
    /** Over the steps that cost nothing, and over the one that does. */
    free: string;
    paid: string;
    steps: [Titled, Titled, Titled, Titled, Titled];
    cta: string;
  };

  /** Three offers on the customer's own phone, and the order somebody began and left. */
  growth: {
    heading: string;
    lead: string;
    /** After what an offer adds to the order: "+350 EGP" on it. */
    adds: string;
    rowLabel: string;
    screens: Record<GrowthScreen, Titled & { alt: string }>;
    /** The words inside the drawings, short as a store's own; `alt` says each drawing whole. */
    drawn: Record<"phone" | "case" | "charger" | "save" | "total" | "ordered" | "add", string> & { counts: readonly [string, string, string] };
    lost: Titled & { plan?: PlanFeatureKey };
    link: string;
  };

  /** The orders likely to come back, seen before they ship. */
  risk: {
    heading: string;
    lead: string;
    points: [Titled, Titled, Titled];
    alt: string;
    /** What the red row in the picture says. */
    caption: string;
    link: string;
  };

  /** One order, followed. */
  journey: {
    heading: string;
    lead: string;
    who: Record<JourneyWho, string>;
    steps: Record<Exclude<JourneyStepId, "profit">, JourneyText & { alt: string }> & { profit: JourneyText };
    /** Over the bar that each cost shortens: what is left of the order so far. */
    leftLabel: string;
    /** The order's card: its accessible name, and the piece on it. */
    cardLabel: string;
    product: string;
    /** Accessible name of the order's sum, and its lines. */
    sumLabel: string;
    sum: Record<OrderLine, string>;
    /** The words inside the steps' drawings (components/order-scene.tsx); each step's `alt` says its drawing whole. */
    drawn: Record<"ad" | "campaign" | "cash" | "buy" | "customer" | "call" | "confirmed" | "waybill" | "shipped" | "collected" | "fees" | "received", string> & { track: readonly string[] };
    back: Titled & { result: string };
    note: string;
  };

  /** The month of the sample store, from its sales to its profit. */
  profit: {
    /** "{sales}", "{profit}". */
    heading: string;
    lead: string;
    listLabel: string;
    lines: Record<MonthLine, string>;
    /** Under a line's name: what that amount is, where merchants mix two up. */
    notes: Partial<Record<MonthLine, string>>;
    link: string;
  };

  pricing: {
    heading: string;
    lead: string;
    /** For a store that already sells a lot: a person to write to. */
    talk: { question: string; link: string };
  };

  /** What the platform does, by outcome, drawn (components/feature-art.tsx); each outcome opens its part of /features, which lists what it is made of. */
  features: {
    heading: string;
    /** The first way to pay, drawn for `sell`. */
    cash: string;
    /** The stages of the order drawn for `manage`. */
    stages: readonly [string, string, string, string];
    groups: { id: FeatureGroupId; title: string; gain: string; alt: string; section: FeatureSectionId }[];
    link: string;
  };

  /** What it works with, and how each thing is joined. */
  integrations: {
    heading: string;
    lead: string;
    toolsLabel: string;
    /** Six tools to open one by one: what each does for a store, and an example in three short steps. */
    tools: (Titled & { name: string; mark: string; example: readonly string[]; plan?: PlanFeatureKey })[];
    exampleLabel: string;
    /** Opens the whole list, by group. */
    all: string;
    ways: Record<ConnectWay, string>;
    groups: { title: string; rows: IntegrationRow[] }[];
  };

  /** The store run from a chat in Claude or ChatGPT (the owner, 2026-12-29): only what its tools do (backend modules/mcp/tools). The figures it answers with are the sample store's. */
  assistant: {
    heading: string;
    lead: string;
    plan: PlanFeatureKey;
    tasksLabel: string;
    exampleLabel: string;
    tasks: Record<AssistantTask, Titled & { ask: string; reply: string }>;
    drawn: {
      case: string;
      colours: string;
      charger: string;
      draft: string;
      home: string;
      /** The page's sections in order, the last of them the one just added. */
      sections: readonly [string, string, string];
      orders: string;
      total: string;
      profit: string;
    };
    connect: { heading: string; steps: Titled[] };
    /** What it can't do, or does only when allowed. */
    facts: string[];
    note: string;
  };

  safety: {
    heading: string;
    facts: (Titled & { id: SafetyFactId; plan?: PlanFeatureKey; link?: { label: string; href: string } })[];
  };

  /** Merchants' own words. Drawn once there is one (components/stories.tsx). */
  stories: {
    heading: string;
    items: Story[];
  };

  faq: {
    heading: string;
    contactLink: string;
    items: Question[];
    /** Asked only while the API sends the pay-per-order plan; its answer is the plan's own (i18n pricing.payPerOrder.faq). */
    orderFee: string;
  };

  /** The way in once more, at the end of this page and of others. */
  final: {
    heading: string;
    /** What an account asks for. */
    body: string;
    primaryCta: string;
    secondaryCta: string;
  };
}

/** The tour's screens in its order; each has its pictures in public/product. */
export const TOUR_SCREENS = ["orders", "home", "analytics", "editor", "store"] as const;
export type TourScreen = (typeof TOUR_SCREENS)[number];

/** The buttons' colours to try (components/store-lab.tsx), and the ways to pay. */
export const SHOP_COLOURS = ["berry", "blue", "green", "navy"] as const;
export type ShopColour = (typeof SHOP_COLOURS)[number];

export const PAY_METHODS = ["cash", "card", "instapay", "wallet"] as const;
export type PayMethod = (typeof PAY_METHODS)[number];

export const GROWTH_SCREENS = ["offer", "form", "after"] as const;
export type GrowthScreen = (typeof GROWTH_SCREENS)[number];

export const JOURNEY_STEPS = ["ad", "order", "confirm", "ship", "deliver", "transfer", "profit"] as const;
export type JourneyStepId = (typeof JOURNEY_STEPS)[number];
export type JourneyWho = "customer" | "team" | "courier" | "zimos";

/** What to ask the store's chat for, each with its sign (components/ask-store.tsx). */
export const ASSISTANT_TASKS = ["add", "price", "page", "sales"] as const;
export type AssistantTask = (typeof ASSISTANT_TASKS)[number];

export type FeatureGroupId = "build" | "sell" | "manage" | "grow" | "analyze";

/** Part of ZIMOS itself, connected directly, joined by a link or a script you paste, or done by hand. */
export type ConnectWay = "builtin" | "direct" | "link" | "manual";

export interface Titled {
  title: string;
  body: string;
}

export interface TourText extends Titled {
  /** Short, on the tab. */
  tab: string;
  alt: string;
  /** In the order of the places numbered on the screen (components/product-tour.tsx PLACES). */
  points: [Titled, Titled, Titled];
}

export interface JourneyText extends Titled {
  time: string;
  /** Where the order is once the step is done, in a word or two: on its card. */
  status: string;
  /** Where the money is after it. */
  money: string;
}

/** Each has its sign (components/data-safety.tsx). */
export type SafetyFactId = "private" | "export" | "account" | "team";

export interface Integration {
  name: string;
  /** Its mark in public/integrations, by file name. */
  mark?: string;
  href?: string;
}

export interface IntegrationRow {
  way: ConnectWay;
  items: Integration[];
  /** Only some plans have it. */
  plan?: PlanFeatureKey;
}

export interface Story {
  quote: string;
  /** The person, then the store and its address. */
  name: string;
  store: string;
  href: string;
}

export interface Question {
  question: string;
  answer: string;
  /** After the answer; `/path` is prefixed with the page's language. */
  link?: { label: string; href: string };
}
