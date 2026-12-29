import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FEATURE_SECTION_IDS, getFeatures } from "@/content/features";
import { GROWTH_SCREENS, getHome } from "@/content/home";
import { ASSISTANT_TASKS, JOURNEY_STEPS, PAY_METHODS, SHOP_COLOURS, TOUR_SCREENS } from "@/content/home/types";
import { getDictionary } from "@/i18n/dictionaries";
import { formatPrice } from "@/lib/format";
import type { PublicOffer } from "@/lib/plan-offer";
import { LAB_PRICE, MONTH_LINES, ORDER_LINES, ORDER_PROFIT, ORDER_RECEIVED, ORDER_RETURN_LOSS, SAMPLE_MONTH, SAMPLE_OFFERS, SAMPLE_ORDER } from "@/lib/sample-store";
import { ROLE_AREAS, TEAM_ROLES } from "@/lib/team-roles";
import { GALLERY, GALLERY_FIRST, GALLERY_LOOKS, HERO_STORES, LIVE_STORES, heroShot } from "@/lib/store-shots";
import { Assistant } from "./assistant";
import { DataSafety } from "./data-safety";
import { Faq } from "./faq";
import { FeatureIndex } from "./feature-index";
import { FinalCta } from "./final-cta";
import { GrowthTools } from "./growth-tools";
import { Hero } from "./hero";
import { HomePricing } from "./home-pricing";
import { Integrations } from "./integrations";
import { OrderJourney } from "./order-journey";
import type { PlanNotes } from "./plan-tag";
import { ProductTour } from "./product-tour";
import { ProfitStatement } from "./profit-statement";
import { RoleGrid } from "./role-grid";
import { StartSteps } from "./start-steps";
import { StoreLab } from "./store-lab";
import { StoreShowcase } from "./store-showcase";
import { StoreViewer } from "./store-viewer";
import { Stories } from "./stories";

/**
 * The home page's sections (app/[locale]/page.tsx), each on its own: what is
 * in the HTML before any script, where its links and buttons go, and that
 * every figure is the API's or the sample store's.
 */

// Next's Link needs the app router: a plain link, without the props an <a> has no use for.
vi.mock("next/link", () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) => createElement("a", { href, className }, children),
}));

const en = getHome("en");
const ar = getHome("ar");
const pounds = (amount: number) => formatPrice(amount * 100, "EGP", "en");
const REGISTER = "https://app.zimos.co/register";

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute("dir");
});

const plan = { currency: "EGP", trialDays: 0, maxStores: 1, maxFunnelsPerMonth: 5, softOrderQuota: 1000, features: ["funnels", "custom_domain"] } satisfies Partial<PublicOffer["plans"][number]>;
const offer: PublicOffer = {
  plans: [
    { ...plan, id: "pro", name: "Pro", monthlyPrice: 91900, yearlyPrice: 919000 },
    { ...plan, id: "starter", name: "Starter", monthlyPrice: 51900, yearlyPrice: 519000 },
  ],
  payPerOrder: { id: "payg", name: "Pay per order", currency: "EGP", feePerOrder: 100, freeOrders: 0, feeChargedAt: "placement", feeGivenBack: false },
};

const NOTES: PlanNotes = { offer, label: getDictionary("en").pricing.onPlans, locale: "en" };

/** A line of the copy as it reads, without the marks of its key words. */
const words = (text: string) => text.replaceAll("**", "");

describe("the words to read first", () => {
  it("are marked in pairs, twice in a line at most, and never shown with their marks", () => {
    for (const copy of [ar, en]) {
      const lines: string[] = [];
      JSON.stringify(copy, (_, value) => (typeof value === "string" ? (lines.push(value), value) : value));
      const marked = lines.filter((line) => line.includes("**"));
      expect(marked.length).toBeGreaterThan(5);
      for (const line of marked) expect([2, 4], line).toContain(line.split("**").length - 1);
      // These go out as plain text, where a mark would be read as it is written.
      expect(JSON.stringify([copy.meta, copy.faq, copy.final])).not.toContain("**");
    }
    const { container } = render(createElement(DataSafety, { copy: en.safety, locale: "en", notes: NOTES }));
    for (const { body } of en.safety.facts) expect(container.textContent).toContain(words(body));
    expect(container.textContent).not.toContain("**");
    expect(container.querySelectorAll(".lz-key")).toHaveLength(en.safety.facts.length);
    // Each is known by its sign before it is read.
    expect(container.querySelectorAll(".lz-sign svg")).toHaveLength(en.safety.facts.length);
  });
});

describe("the page", () => {
  // Behind such a boundary React writes a section at the end of the document, hidden: a link to it found it too late.
  it("holds every section in its own place, none of them waiting behind a boundary", () => {
    const code = readFileSync(join(__dirname, "../app/[locale]/page.tsx"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code).not.toMatch(/Suspense|lazy\(|dynamic\(/);
  });

  it("goes from the store's design to its orders, to what it is run with, to its price, with one dark ground among them", () => {
    const code = readFileSync(join(__dirname, "../app/[locale]/page.tsx"), "utf8");
    const order = ["Hero", "StoreShowcase", "StoreLab", "GrowthTools", "OrderJourney", "ProductTour", "Integrations", "Assistant", "DataSafety", "StartSteps", "HomePricing", "Faq", "FinalCta"];
    const places = order.map((name) => code.indexOf(`<${name} `));
    expect(places).not.toContain(-1);
    expect(places).toEqual([...places].sort((a, b) => a - b));
    const { container } = render(createElement(Integrations, { copy: en.integrations, notes: NOTES }));
    expect(container.querySelector(".dark")).toBeNull();
  });
});

describe("the opening", () => {
  it("says what is made here in the page's title, and leads to the sign-up and to the templates", () => {
    render(createElement(Hero, { copy: en.hero, templates: en.templates, locale: "en", offer }));
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(en.hero.title.join(" "));
    expect(screen.getByRole("link", { name: en.hero.primaryCta }).getAttribute("href")).toBe(REGISTER);
    expect(screen.getByRole("link", { name: en.hero.secondaryCta }).getAttribute("href")).toBe("#templates");
  });

  it("states the lowest monthly price and one order's fee as the console has them, and no price when it can't be asked", () => {
    const terms = (given: PublicOffer | null) => {
      const { container, unmount } = render(createElement(Hero, { copy: en.hero, templates: en.templates, locale: "en", offer: given }));
      const text = container.querySelector(".zm-hero__terms")!.textContent!.replace(/\s+/g, " ");
      unmount();
      return text;
    };
    const free = words(en.hero.terms.free);
    expect(terms(offer)).toBe(`${free}from EGP 519 a month or EGP 1 an order`);
    expect(terms({ ...offer, payPerOrder: null })).toBe(`${free}from EGP 519 a month`);
    expect(terms(null)).toBe(free);
    expect(free).not.toMatch(/\d/);
  });

  it("keeps the wall of stores behind it a decoration, never ahead of the store in front", () => {
    const { container } = render(createElement(Hero, { copy: en.hero, templates: en.templates, locale: "en", offer }));
    expect(container.querySelector(".zm-wall")!.getAttribute("aria-hidden")).toBe("true");
    for (const img of container.querySelectorAll<HTMLImageElement>(".zm-wall img")) {
      expect(img.alt).toBe("");
      expect(img.getAttribute("loading")).toBe("lazy");
    }
  });

  it("shows one store on both devices, asked for ahead of the page's other pictures, and another kind on a press", () => {
    const { container } = render(createElement(Hero, { copy: en.hero, templates: en.templates, locale: "en", offer }));
    const shown = () => [...container.querySelectorAll(".zm-stage img")].map((img) => img.getAttribute("src"));
    const first = HERO_STORES[0];
    expect(shown()).toEqual([heroShot(first, "en", "desk"), heroShot(first, "en", "phone")]);
    for (const img of container.querySelectorAll<HTMLImageElement>(".zm-stage img")) {
      expect(img.getAttribute("fetchpriority")).toBe("high");
      expect(img.alt).toContain(en.templates.names[first]);
      expect(Number(img.getAttribute("width")) * Number(img.getAttribute("height"))).toBeGreaterThan(0);
    }
    // Nothing lies over the store: its two pictures are all there is.
    expect(container.querySelector(".zm-stage__store")!.textContent).toBe("");
    // Each goes by its trade in a word, so they stand in one line, and no two by the same; a merchant's own is shown as it is live.
    for (const { stages } of [en.hero, ar.hero]) for (const trade of Object.values(stages)) expect(trade.length).toBeLessThanOrEqual(12);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(HERO_STORES.map((look) => en.hero.stages[look]));
    expect(new Set(screen.getAllByRole("button").map((b) => b.textContent)).size).toBe(HERO_STORES.length);
    const look = HERO_STORES.find((store) => LIVE_STORES[store])!;
    fireEvent.click(screen.getByRole("button", { name: en.hero.stages[look] }));
    expect(shown()).toEqual(["desk", "phone"].map((device) => `/stores/live/${LIVE_STORES[look].id}-${device}.webp`));
    // A template shown here is one of the gallery's, so its credit is on the credits page.
    for (const look of HERO_STORES) expect(GALLERY_LOOKS).toContain(look);
  });
});

describe("the product tour", () => {
  const shown = (container: HTMLElement) => container.querySelector<HTMLElement>('[role="tabpanel"]:not([hidden])')!;

  it("has every screen's words in the HTML, one screen shown at a time", () => {
    const { container } = render(createElement(ProductTour, { copy: en.tour, locale: "en" }));
    for (const name of TOUR_SCREENS) {
      const text = en.tour.screens[name];
      expect(container.textContent).toContain(text.title);
      for (const point of text.points) expect(container.textContent).toContain(point.body);
    }
    expect(container.querySelectorAll('[role="tabpanel"]:not([hidden])')).toHaveLength(1);
    fireEvent.click(screen.getByRole("tab", { name: en.tour.screens.orders.tab }));
    expect(within(shown(container)).getByRole("heading", { level: 3 }).textContent).toBe(en.tour.screens.orders.title);
  });

  it("changes windows from the tab's own side, and only for someone who takes the motion", async () => {
    const doc = document as unknown as { startViewTransition?: unknown };
    const page = document.documentElement;
    const sides: (string | undefined)[] = [];
    let end = () => {};
    doc.startViewTransition = (change: () => void) => {
      sides.push(page.dataset.tour);
      change();
      return { ready: Promise.resolve(), finished: new Promise<void>((done) => (end = done)) };
    };
    const media = vi.spyOn(window, "matchMedia");
    const motion = (less: boolean) => media.mockReturnValue({ matches: less } as MediaQueryList);
    try {
      motion(false);
      const { container } = render(createElement(ProductTour, { copy: en.tour, locale: "en" }));
      const tabs = screen.getAllByRole("tab");
      fireEvent.click(tabs[2]);
      expect(shown(container).id).toBe(tabs[2].getAttribute("aria-controls"));
      fireEvent.click(tabs[1]);
      page.dir = "rtl";
      fireEvent.click(tabs[3]);
      fireEvent.keyDown(screen.getByRole("tablist"), { key: "Home" });
      expect(shown(container).id).toBe(tabs[0].getAttribute("aria-controls"));
      expect(sides).toEqual(["from-right", "from-left", "from-left"]);
      end();
      await vi.waitFor(() => expect(page.dataset.tour).toBeUndefined());

      motion(true);
      fireEvent.click(tabs[4]);
      expect(sides).toHaveLength(3);
      expect(shown(container).id).toBe(tabs[4].getAttribute("aria-controls"));
    } finally {
      media.mockRestore();
      page.dir = "";
      delete doc.startViewTransition;
    }
  });

  it("is one stop for Tab, and its arrows go the way the page reads", () => {
    render(createElement(ProductTour, { copy: en.tour, locale: "en" }));
    const tab = (at: number) => screen.getAllByRole("tab")[at];
    const press = (key: string) => fireEvent.keyDown(screen.getByRole("tablist"), { key });
    expect(screen.getAllByRole("tab").map((el) => el.tabIndex)).toEqual(TOUR_SCREENS.map((_, i) => (i === 0 ? 0 : -1)));
    press("ArrowRight");
    expect(tab(1).getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(tab(1));
    press("End");
    press("ArrowRight");
    expect(tab(0).getAttribute("aria-selected")).toBe("true");
    document.documentElement.dir = "rtl";
    press("ArrowLeft");
    expect(tab(1).getAttribute("aria-selected")).toBe("true");
  });

  it("keeps a chosen place lit and close, until it is chosen again or the whole screen is asked for", () => {
    const { container } = render(createElement(ProductTour, { copy: en.tour, locale: "en" }));
    const point = within(shown(container)).getByRole("button", { name: new RegExp(en.tour.screens[TOUR_SCREENS[0]].points[1].title) });
    fireEvent.click(point);
    expect(point.getAttribute("aria-pressed")).toBe("true");
    expect([...shown(container).querySelectorAll(".zm-place")].map((el) => el.classList.contains("is-lit"))).toEqual([false, true, false]);
    expect(shown(container).querySelector(".zm-view__stage")!.classList.contains("is-close")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: en.tour.whole }));
    expect(point.getAttribute("aria-pressed")).toBe("false");
    expect(shown(container).querySelector(".is-lit, .is-close")).toBeNull();
    // Its number on the screen does the same for a pointer, and is no stop for the keyboard.
    const pin = shown(container).querySelectorAll<HTMLButtonElement>(".zm-pin")[1];
    expect(pin.tabIndex).toBe(-1);
    fireEvent.click(pin);
    expect(point.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("the templates", () => {
  const cards = (container: HTMLElement) => container.querySelectorAll(".zm-stores__grid > li:not([hidden])").length;

  it("show the first six, every one on asking, and a kind on its own", () => {
    const { container } = render(createElement(StoreShowcase, { copy: en.templates, locale: "en" }));
    expect(container.querySelectorAll(".zm-stores__grid > li")).toHaveLength(GALLERY.length);
    expect(cards(container)).toBe(GALLERY_FIRST);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${en.templates.kinds.food}`) }));
    expect(cards(container)).toBe(GALLERY.filter((store) => store.kind === "food").length);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${en.templates.kinds.all}`) }));
    fireEvent.click(screen.getByRole("button", { name: en.templates.showAll.replace("{n}", String(GALLERY.length)) }));
    expect(cards(container)).toBe(GALLERY.length);
  });

  it("are links to the whole page of each store, for a reader without script", () => {
    const { container } = render(createElement(StoreShowcase, { copy: en.templates, locale: "en" }));
    const first = container.querySelector<HTMLAnchorElement>(".zm-store[data-template]")!;
    expect(first.getAttribute("href")).toBe(`/stores/full/look-${GALLERY[0].look}-en-desk.webp`);
    expect(first.dataset.template).toBe(GALLERY[0].look);
    expect(first.textContent).toContain(en.templates.names[GALLERY[0].look]);
  });

  it("say which are merchants' own live stores, and the viewer leads to them", () => {
    const { container } = render(createElement(StoreShowcase, { copy: en.templates, locale: "en" }));
    for (const card of container.querySelectorAll<HTMLAnchorElement>(".zm-store")) {
      const live = Boolean(LIVE_STORES[card.dataset.template!]);
      expect(card.textContent!.includes(en.templates.liveBadge), card.dataset.template).toBe(live);
    }
    cleanup();
    const open = (look: string) => render(createElement(StoreViewer, { copy: en.templates, locale: "en", list: [], at: GALLERY_LOOKS.indexOf(look), onMove() {}, onClose() {} }));
    open("25");
    expect(screen.getByRole("link", { name: en.templates.visit, hidden: true }).getAttribute("href")).toBe("https://www.nare-eg.store");
    cleanup();
    open("12");
    expect(screen.queryByRole("link", { name: en.templates.visit, hidden: true })).toBeNull();
  });

  it("open large on either device, and go to the one beside them within the kind", () => {
    const onMove = vi.fn();
    const { container } = render(createElement(StoreViewer, { copy: en.templates, locale: "en", list: [0, 5, 6], at: 5, onMove, onClose() {} }));
    const picture = () => container.querySelector(".zm-viewer__page img")!.getAttribute("src");
    expect(picture()).toBe(`/stores/full/look-${GALLERY[5].look}-en-desk.webp`);
    fireEvent.click(screen.getByRole("button", { name: en.templates.onPhone, hidden: true }));
    expect(picture()).toBe(`/stores/full/look-${GALLERY[5].look}-en-phone.webp`);
    fireEvent.click(screen.getByRole("button", { name: en.templates.next, hidden: true }));
    fireEvent.click(screen.getByRole("button", { name: en.templates.previous, hidden: true }));
    expect(onMove.mock.calls).toEqual([[6], [0]]);
    expect(screen.getByRole("link", { name: en.templates.cta, hidden: true }).getAttribute("href")).toBe(REGISTER);
  });
});

describe("the small store to try", () => {
  const lab = () => render(createElement(StoreLab, { lab: en.lab, payments: en.payments, locale: "en" }));

  it("takes the name and the colour typed and picked, in both its sections", () => {
    const { container } = lab();
    const names = () => [...container.querySelectorAll(".zm-shop__bar b")].map((el) => el.textContent);
    const grounds = () => [...container.querySelectorAll<HTMLElement>(".zm-lab__ground")].map((el) => el.style.getPropertyValue("--shop"));
    expect(names()).toEqual([en.lab.namePlaceholder, en.lab.namePlaceholder]);
    fireEvent.change(screen.getByLabelText(en.lab.nameLabel), { target: { value: "Dar Sara" } });
    expect(names()).toEqual(["Dar Sara", "Dar Sara"]);
    fireEvent.change(screen.getByLabelText(en.lab.nameLabel), { target: { value: "  " } });
    expect(names()).toEqual([en.lab.namePlaceholder, en.lab.namePlaceholder]);

    const before = grounds()[0];
    fireEvent.click(screen.getByRole("radio", { name: en.lab.colours.green }));
    expect(grounds()[0]).not.toBe(before);
    expect(new Set(grounds()).size).toBe(1);
    expect(screen.getAllByRole("radio")).toHaveLength(SHOP_COLOURS.length + PAY_METHODS.length);
  });

  it("goes from its button to the ways to pay, one explained at a time, at the price of what it sells", () => {
    const { container } = lab();
    expect(screen.getByRole("link", { name: en.lab.buy }).getAttribute("href")).toBe("#payments");
    const how = () => [...container.querySelectorAll('[aria-live] > div:not([hidden])')].map((el) => el.querySelector("h3")!.textContent);
    expect(how()).toEqual([en.payments.methods.cash.title]);
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(`^${en.payments.methods.wallet.title}`) }));
    expect(how()).toEqual([en.payments.methods.wallet.title]);
    for (const price of container.querySelectorAll(".zm-shop__item p, .zm-shop__line b")) expect(price.textContent).toBe(pounds(LAB_PRICE));
    // The ways known by a logo wear it, on the choice and in the summary.
    expect([...container.querySelectorAll(".zm-pay .zm-pay__logos img")].map((img) => img.getAttribute("src"))).toEqual(["instapay", "vodafone", "orange", "we"].map((logo) => `/payments/${logo}.png`));
    expect(container.querySelectorAll('[aria-live] > div:not([hidden]) .zm-pay__logos img')).toHaveLength(3);
  });
});

describe("the way to a live store", () => {
  it("is five steps, and says which cost nothing and which one is paid for", () => {
    const { container } = render(createElement(StartSteps, { copy: en.start }));
    const steps = [...container.querySelectorAll(".zm-start li")];
    expect(steps.map((li) => li.querySelector("h3")!.textContent)).toEqual(en.start.steps.map((step) => step.title));
    expect(steps.map((li) => li.classList.contains("is-paid"))).toEqual([false, false, false, false, true]);
    expect(steps[0].textContent).toContain(en.start.free);
    expect(steps[4].textContent).toContain(en.start.paid);
    expect(screen.getByRole("link", { name: en.start.cta }).getAttribute("href")).toBe(REGISTER);
  });
});

describe("the offers on the customer's phone", () => {
  it("are three screens, each described, and the way to every marketing tool", () => {
    const { container } = render(createElement(GrowthTools, { copy: en.growth, locale: "en", notes: NOTES }));
    for (const id of GROWTH_SCREENS) {
      expect(screen.getByRole("heading", { level: 3, name: en.growth.screens[id].title })).toBeTruthy();
      expect(screen.getByRole("img", { name: en.growth.screens[id].alt })).toBeTruthy();
    }
    // What each adds is the difference its own picture shows.
    const adds = [...container.querySelectorAll(".zm-grow__adds strong")].map((el) => el.textContent);
    expect(adds).toEqual(["+360", "+350", "+950"]);
    expect(en.growth.screens.offer.alt).toMatch(/EGP 450, two for 810/);
    expect(en.growth.screens.form.alt).toMatch(/79,900, a case added for 350 .* 80,250/);
    expect(en.growth.screens.after.alt).toContain("EGP 950 instead of 1,100");
    expect(screen.getByRole("link", { name: en.growth.link }).getAttribute("href")).toBe("/en/features#marketing");
  });
});

describe("the store run from a chat", () => {
  it("has every chat in the HTML, shows the one chosen, and names the plans it comes with", () => {
    const [pro, starter] = offer.plans;
    const given = { ...offer, plans: [{ ...pro, features: [...pro.features, "api_access"] }, starter] };
    const { container } = render(createElement(Assistant, { copy: en.assistant, locale: "en", notes: { ...NOTES, offer: given } }));
    const talks = [...container.querySelectorAll<HTMLElement>(".zm-ask__talk")];
    expect(talks.map((talk) => talk.querySelector(".zm-ask__said")!.textContent)).toEqual(ASSISTANT_TASKS.map((task) => en.assistant.tasks[task].ask));
    expect(talks.map((talk) => talk.hidden)).toEqual([false, true, true, true]);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.assistant.tasks.sales.title) }));
    expect(talks.map((talk) => talk.hidden)).toEqual([true, true, true, false]);
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
    expect(container.querySelector(".lz-plans")!.textContent).toBe("On Pro");
  });

  it.each(["en", "ar"] as const)("answers with the sample store's own figures (%s)", (locale) => {
    const { assistant } = getHome(locale);
    const { container } = render(createElement(Assistant, { copy: assistant, locale, notes: NOTES }));
    const [add, price, , sales] = [...container.querySelectorAll(".zm-ask__talk")].map((talk) => talk.textContent!);
    const { cases, charger } = SAMPLE_OFFERS;
    // What is asked for, and what the store then shows.
    expect(assistant.tasks.add.ask).toContain(String(cases[0]));
    expect(add).toContain(formatPrice(cases[0] * 100, "EGP", locale));
    for (const amount of [charger.now, charger.before]) {
      expect(assistant.tasks.price.ask).toContain(amount.toLocaleString("en"));
      expect(price).toContain(formatPrice(amount * 100, "EGP", locale));
    }
    for (const { amount } of [SAMPLE_MONTH.total, SAMPLE_MONTH.profit]) expect(sales).toContain(formatPrice(amount * 100, "EGP", locale));
  });
});

describe("one order, followed", () => {
  it("is whole in the HTML: its steps in order, who does each, and the sum down to the profit", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    expect([...container.querySelectorAll(".zm-steps h3")].map((el) => el.textContent)).toEqual(JOURNEY_STEPS.map((id) => en.journey.steps[id].title));
    for (const id of JOURNEY_STEPS) if (id !== "profit") expect(screen.getByRole("img", { name: en.journey.steps[id].alt, hidden: true })).toBeTruthy();
    // The transfer's drawing says what its words are worked out from.
    expect(en.journey.steps.transfer.alt).toContain(ORDER_RECEIVED.toLocaleString("en"));
    const lines = [...container.querySelectorAll(".zm-order-sum > div")];
    const kept = ["value", "profit"];
    expect(lines.map((line) => line.querySelector("dd")!.textContent)).toEqual(ORDER_LINES.map(({ id, amount }) => `${kept.includes(id) ? "" : "−"}${pounds(amount)}`));
    expect(container.querySelector(".zm-steps [data-step=profit] .zm-steps__money")!.textContent).toContain(pounds(ORDER_PROFIT));
    expect(container.querySelector(".zm-back")!.textContent).toContain(pounds(ORDER_RETURN_LOSS));
    // It opens at the result, every stop behind it, before any script.
    expect(container.querySelectorAll(".zm-stops .is-read")).toHaveLength(JOURNEY_STEPS.length);
    expect(container.querySelector(".zm-steps > div:not([hidden])")!.getAttribute("data-step")).toBe("profit");
  });

  it("opens one stop at a time, with what is left of the order by then beside it", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    const open = (id: (typeof JOURNEY_STEPS)[number]) => {
      fireEvent.click(screen.getByRole("button", { name: en.journey.steps[id].title }));
      const shown = [...container.querySelectorAll(".zm-steps > div:not([hidden])")].map((el) => el.getAttribute("data-step"));
      expect(shown).toEqual([id]);
      expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
      expect(container.querySelectorAll(".zm-stops .is-read")).toHaveLength(JOURNEY_STEPS.indexOf(id) + 1);
    };
    const left = () => screen.getByRole("complementary", { name: en.journey.cardLabel }).querySelector(".zm-money__left b")!.textContent;
    open("ad");
    expect(left()).toBe(`−${pounds(SAMPLE_ORDER.ads)}`);
    open("order");
    expect(left()).toBe(pounds(SAMPLE_ORDER.price - SAMPLE_ORDER.ads));
    open("transfer");
    expect(left()).toBe(pounds(ORDER_PROFIT));
    // At the last stop the sum says it, so nothing says it twice.
    open("profit");
    expect(screen.queryByRole("complementary")).toBeNull();
  });

  it("draws the order's sum on one scale: a cost hangs from the end of what was left before it", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    let left = 100;
    for (const [i, bar] of [...container.querySelectorAll<HTMLElement>(".zm-order-sum i")].entries()) {
      const from = parseFloat(bar.style.getPropertyValue("--from"));
      const size = parseFloat(bar.style.getPropertyValue("--size"));
      if (["value", "profit"].includes(ORDER_LINES[i].id)) {
        expect(from).toBe(0);
        expect(size).toBeCloseTo(left, 1);
      } else {
        expect(from + size).toBeCloseTo(left, 1);
        left = from;
      }
    }
  });

  it("leaves no amount unfilled, in either language", () => {
    for (const [locale, copy] of [["en", en], ["ar", ar]] as const) {
      const { container, unmount } = render(createElement(OrderJourney, { copy: copy.journey, locale }));
      expect(container.textContent).not.toMatch(/[{}]/);
      unmount();
    }
  });
});

describe("a month's sum", () => {
  it("draws each line from where the one above it stopped, on one scale", () => {
    const { container } = render(createElement(ProfitStatement, { copy: en.profit, locale: "en" }));
    const heading = screen.getByRole("heading", { level: 2 }).textContent;
    expect(heading).toBe(en.profit.heading.replace("{sales}", pounds(SAMPLE_MONTH.total.amount)).replace("{profit}", pounds(SAMPLE_MONTH.profit.amount)));
    const bars = [...container.querySelectorAll<HTMLElement>(".zm-sum i")].map((bar) => ({
      from: parseFloat(bar.style.getPropertyValue("--from")),
      size: parseFloat(bar.style.getPropertyValue("--size")),
    }));
    expect(bars).toHaveLength(MONTH_LINES.length);
    let end = 0;
    bars.forEach(({ from, size }, i) => {
      if (!MONTH_LINES[i].sum) expect(from + size, MONTH_LINES[i].id).toBeCloseTo(end, 1);
      else expect(from).toBe(0);
      end = MONTH_LINES[i].sum ? size : from;
    });
  });

  it("says under the lines merchants mix up what each is, and under the last what it leaves out", () => {
    const { container } = render(createElement(ProfitStatement, { copy: en.profit, locale: "en" }));
    for (const note of Object.values(en.profit.notes)) expect(screen.getByText(note)).toBeTruthy();
    expect(container.querySelector(".zm-sum > div:last-child p")!.textContent).toBe(en.profit.notes.profit);
  });
});

describe("what it does, works with and keeps safe", () => {
  it("opens each outcome's own part of the features page", () => {
    render(createElement(FeatureIndex, { copy: en.features, locale: "en" }));
    expect(en.features.groups.map((group) => group.id)).toEqual(["build", "sell", "manage", "grow", "analyze"]);
    for (const { title, section } of en.features.groups) {
      expect(FEATURE_SECTION_IDS).toContain(section);
      expect(screen.getByRole("link", { name: title }).getAttribute("href")).toBe(`/en/features#${section}`);
    }
    // Each is a picture, told whole to whoever does not see it.
    for (const { alt } of en.features.groups) expect(screen.getByRole("img", { name: alt })).toBeTruthy();
    expect(ar.features.groups.map((group) => group.section)).toEqual(en.features.groups.map((group) => group.section));
  });

  it("says of each thing how it is joined, so nothing done by hand reads as a connection", () => {
    render(createElement(Integrations, { copy: en.integrations, notes: NOTES }));
    // The whole list is in sight, with nothing to press.
    expect(screen.getByRole("heading", { level: 3, name: en.integrations.all }).closest("details")).toBeNull();
    const shipping = screen.getByRole("heading", { level: 4, name: "Shipping" }).parentElement!;
    const rows = within(shipping).getAllByRole("listitem");
    expect(rows.map((row) => row.querySelector("small")!.textContent)).toEqual([en.integrations.ways.direct, en.integrations.ways.manual]);
    // The same things, joined the same way, in both languages.
    const shape = (copy: typeof en) => copy.integrations.groups.map(({ rows }) => rows.map(({ way, plan, items }) => [way, plan, items.map((item) => item.mark ?? null)]));
    expect(shape(ar)).toEqual(shape(en));
  });

  it("opens a tool at a time, and holds every tool's words in the HTML", () => {
    const { container } = render(createElement(Integrations, { copy: en.integrations, notes: NOTES }));
    const open = () => container.querySelectorAll<HTMLElement>(".zm-tools__answer > div:not([hidden])");
    for (const tool of en.integrations.tools) {
      for (const words of [tool.body.replaceAll("**", ""), ...tool.example]) expect(container.textContent).toContain(words);
      fireEvent.click(screen.getByRole("button", { name: tool.name }));
      expect(open()).toHaveLength(1);
      expect(open()[0].textContent).toContain(tool.title);
    }
  });

  it("says what is true of the data, and leads to what each role opens", () => {
    render(createElement(DataSafety, { copy: en.safety, locale: "en", notes: NOTES }));
    for (const { title } of en.safety.facts) expect(screen.getByRole("heading", { level: 3, name: title })).toBeTruthy();
    const { link } = en.safety.facts.find((fact) => fact.link)!;
    expect(screen.getByRole("link", { name: link!.label }).getAttribute("href")).toBe("/en/features#team");
  });

  it("draws which parts of the store each role opens, as the API gives the roles", () => {
    const { names, areas } = getFeatures("en").roles;
    render(createElement(RoleGrid, { copy: getFeatures("en").roles }));
    for (const { id, opens } of TEAM_ROLES) {
      const row = screen.getByRole("rowheader", { name: names[id] }).parentElement!;
      expect([...row.querySelectorAll(".is-open")].map((cell) => cell.textContent)).toEqual(ROLE_AREAS.filter((area) => (opens as readonly string[]).includes(area)).map((area) => areas[area]));
    }
  });

  it("names beside a thing the plans that have it, as the API lists them, and nothing when all do or none can be read", () => {
    const team = (given: PublicOffer | null) => {
      const { container, unmount } = render(createElement(DataSafety, { copy: en.safety, locale: "en", notes: { ...NOTES, offer: given } }));
      const tags = [...container.querySelectorAll(".lz-plans")].map((el) => el.textContent);
      unmount();
      return tags;
    };
    const [pro, starter] = offer.plans;
    const withTeam = { ...pro, features: [...pro.features, "staff_accounts"] };
    expect(team({ ...offer, plans: [withTeam, starter] })).toEqual(["On Pro"]);
    expect(team({ ...offer, plans: [withTeam] })).toEqual([]);
    expect(team(null)).toEqual([]);
  });
});

describe("merchants' own words", () => {
  it("are not there while there are none, and nothing stands in for them", () => {
    expect(en.stories.items).toEqual([]);
    expect(ar.stories.items).toEqual([]);
    expect(render(createElement(Stories, { copy: en.stories })).container.innerHTML).toBe("");
  });

  it("are printed under the merchant's name with a link to the store", () => {
    const story = { quote: "Words of the merchant.", name: "A merchant", store: "store.example", href: "https://store.example" };
    render(createElement(Stories, { copy: { heading: en.stories.heading, items: [story] } }));
    const figure = screen.getByRole("figure");
    expect(within(figure).getByText(story.quote).closest("blockquote")).not.toBeNull();
    expect(within(figure).getByRole("link", { name: story.store }).getAttribute("href")).toBe(story.href);
  });
});

describe("the questions", () => {
  it("are native disclosures with their answers in the HTML, and links that keep the language", () => {
    const { container } = render(createElement(Faq, { heading: en.faq.heading, contactLink: en.faq.contactLink, items: en.faq.items, locale: "en" }));
    const details = [...container.querySelectorAll("details")];
    expect(details).toHaveLength(en.faq.items.length);
    expect(details.some((el) => el.open)).toBe(false);
    for (const item of en.faq.items) expect(container.textContent).toContain(item.answer);
    expect(screen.getByRole("link", { name: en.faq.contactLink }).getAttribute("href")).toBe("/en/contact");
    for (const { link } of en.faq.items) if (link) expect(container.querySelector(`a[href="/en${link.href}"]`)).not.toBeNull();
    expect(ar.faq.items).toHaveLength(en.faq.items.length);
  });
});

describe("the closing band", () => {
  it("says what an account asks for, and has the way in and the way back", () => {
    render(createElement(FinalCta, { copy: en.final, locale: "en" }));
    // Its stores are a picture of the answer: nothing for a screen reader to stop at.
    expect(screen.queryAllByRole("img")).toHaveLength(0);
    expect(screen.getByText(en.final.body)).toBeTruthy();
    expect(screen.getByRole("link", { name: en.final.primaryCta }).getAttribute("href")).toBe(REGISTER);
    expect(screen.getByRole("link", { name: en.final.secondaryCta }).getAttribute("href")).toBe("https://app.zimos.co/login");
  });
});

describe("the home page's plans", () => {
  it("are the API's, with the short list only, and said kindly when there is none", () => {
    const pricing = getDictionary("en").pricing;
    const { container } = render(createElement(HomePricing, { copy: en.pricing, words: pricing, offer, locale: "en" }));
    expect(screen.getByRole("link", { name: en.pricing.talk.link }).getAttribute("href")).toBe("/en/contact");
    expect(screen.getAllByRole("heading", { level: 3 }).map((el) => el.textContent)).toEqual(["Pro", "Starter", pricing.payPerOrder.name]);
    expect(container.querySelector(".zp-compare, .zp-cost")).toBeNull();
    expect([...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')].map((radio) => radio.name)).toEqual(["home-pricing-cycle", "home-pricing-cycle"]);
    cleanup();
    render(createElement(HomePricing, { copy: en.pricing, words: pricing, offer: null, locale: "en" }));
    expect(screen.getByText(pricing.comingSoon)).toBeTruthy();
  });
});
