import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { formatPrice } from "@/lib/format";
import { plansWith, type PublicOffer } from "@/lib/plan-offer";
import { ORDER_LINES, ORDER_PROFIT, ORDER_RETURN_LOSS, SAMPLE_ORDER } from "@/lib/sample-store";
import { GALLERY, GALLERY_FIRST, LIVE_STORES } from "@/lib/store-shots";
import { AskStore } from "./ask-store";
import { ConnectTools } from "./connect-tools";
import { DashboardShow } from "./dashboard-show";
import { HomeEffects } from "./home-effects";
import { HomeFaq } from "./home-faq";
import { HomeHeader } from "./home-header";
import { HomePlans } from "./home-plans";
import { OrderJourney } from "./order-journey";
import { OrderSum } from "./order-sum";
import { StoreLab } from "./store-lab";
import { StoreShowcase } from "./store-showcase";
import { StoreViewer } from "./store-viewer";

/**
 * The home page's own parts (app/[locale]/page.tsx): the plans with both
 * cycles in the HTML, the header, the stores gallery, the questions, and the
 * motion that starts once the page is idle.
 */

vi.mock("next/navigation", () => ({ usePathname: () => "/en" }));
// Next's Link needs the app router: a plain link, without the props an <a> has no use for.
vi.mock("next/link", () => ({
  default: ({ href, children, onClick, className, "aria-label": label }: { href: string; children: ReactNode; onClick?: () => void; className?: string; "aria-label"?: string }) =>
    createElement("a", { href, onClick, className, "aria-label": label }, children),
}));

const en = getDictionary("en");

let media: Record<string, boolean>;
beforeEach(() => {
  media = {};
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: media[query] ?? false, media: query, addEventListener() {}, removeEventListener() {} }));
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.documentElement.className = "";
  document.body.innerHTML = "";
});

const offer: PublicOffer = {
  plans: [
    { id: "starter", name: "Starter", currency: "EGP", monthlyPrice: 31900, yearlyPrice: 319000, trialDays: 0, maxStores: 1, maxFunnelsPerMonth: 5, softOrderQuota: 1000, features: ["funnels", "custom_domain"] },
    { id: "max", name: "Max", currency: "EGP", monthlyPrice: 111900, yearlyPrice: 1119000, trialDays: 0, maxStores: null, maxFunnelsPerMonth: null, softOrderQuota: null, features: ["email_campaigns"] },
  ],
  payPerOrder: { id: "payg", name: "Pay per order", currency: "EGP", feePerOrder: 75, freeOrders: 50, feeChargedAt: "confirmation" },
};

describe("the home page's plans", () => {
  it("puts both cycles' prices in the HTML, for a reader without script", () => {
    const { container } = render(createElement(HomePlans, { initial: offer, copy: en.pricing, locale: "en" }));
    const text = container.textContent ?? "";
    for (const figure of ["319", "3,190", "1,119", "11,190"]) expect(text).toContain(figure);
    expect(container.querySelectorAll(".zm-m").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".zm-y").length).toBeGreaterThan(0);
  });

  it("switches the cycle with two radios the tag manager knows, and signs up for the plan and cycle", () => {
    const { container } = render(createElement(HomePlans, { initial: offer, copy: en.pricing, locale: "en" }));
    const radios = [...container.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios.map((r) => r.name)).toEqual(["home-pricing-cycle", "home-pricing-cycle"]);
    expect(radios[1].classList.contains("cycle-yearly")).toBe(true);
    const starter = screen.getByRole("heading", { name: "Starter" }).closest("li")!;
    expect(starter.getAttribute("aria-labelledby")).toBe(screen.getByRole("heading", { name: "Starter" }).id);
    const links = [...starter.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["https://app.zimos.co/register?plan=starter&cycle=monthly", "https://app.zimos.co/register?plan=starter&cycle=yearly"]);
    fireEvent.click(radios[1]);
    expect(radios[1].checked).toBe(true);
  });

  it("marks the middle of three plans, with its badge and the sky button, and no other", () => {
    const three: PublicOffer = {
      plans: [offer.plans[0], { ...offer.plans[0], id: "pro", name: "Pro", monthlyPrice: 71900, yearlyPrice: 719000 }, offer.plans[1]],
      payPerOrder: offer.payPerOrder,
    };
    const { container } = render(createElement(HomePlans, { initial: three, copy: en.pricing, locale: "en" }));
    const hot = container.querySelectorAll(".zp-plan--hot");
    expect(hot).toHaveLength(1);
    expect([...container.querySelectorAll(".zp-plan")].indexOf(hot[0])).toBe(1);
    expect(hot[0].getAttribute("aria-labelledby")).toBe(screen.getByRole("heading", { name: "Pro" }).id);
    expect(hot[0].querySelector(".zp-badge")?.textContent).toBe(en.pricing.mostPopular);
    expect([...hot[0].querySelectorAll("a")].every((a) => a.classList.contains("zp-btn--hot"))).toBe(true);
    expect(container.querySelectorAll(".zp-badge")).toHaveLength(1);
    // The others keep the blue button.
    expect([...container.querySelectorAll(".zp-plan:not(.zp-plan--hot) a")].every((a) => a.className === "zp-btn")).toBe(true);
    cleanup();
    // Two plans: no badge at all.
    const { container: two } = render(createElement(HomePlans, { initial: offer, copy: en.pricing, locale: "en" }));
    expect(two.querySelector(".zp-plan--hot, .zp-badge")).toBeNull();
  });

  it("writes the price large between its currency and its period, billed monthly under it", () => {
    const { container } = render(createElement(HomePlans, { initial: offer, copy: en.pricing, locale: "en" }));
    const monthly = container.querySelector(".zp-plan .zm-m")!;
    const price = monthly.querySelector(".zp-price")!;
    expect([...price.children].map((part) => part.textContent)).toEqual(["EGP", "319", en.pricing.perMonth]);
    expect(price.querySelector("strong")?.textContent).toBe("319");
    expect(monthly.querySelector(".zp-psub")?.textContent).toBe(en.pricing.billedMonthly);
    // The limits as chips, the button at the card's foot.
    expect([...container.querySelectorAll(".zp-plan")[0].querySelectorAll(".zp-lim span")].map((chip) => chip.textContent)).toEqual(["Stores: 1", "Funnels a month: 5", "Orders a month: 1,000"]);
    expect(container.querySelectorAll(".zp-plan")[0].lastElementChild?.classList.contains("zp-buy")).toBe(true);
  });

  it("offers pay per order as its own wide card, and says so kindly when there is no plan", () => {
    render(createElement(HomePlans, { initial: offer, copy: en.pricing, locale: "en" }));
    const ppo = screen.getByRole("listitem", { name: "Pay per order" });
    expect(ppo.classList.contains("zp-ppo--wide")).toBe(true);
    expect(ppo.querySelector(".zp-ppo-price")?.textContent?.replace(/\s+/g, " ")).toBe("EGP 0.75 / order");
    expect(screen.getByRole("heading", { name: en.pricing.payPerOrder.title }).closest("li")).toBe(ppo);
    const link = ppo.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("https://app.zimos.co/register?plan=payg");
    expect(link.className).toBe("zp-btn zp-btn--dark");
    cleanup();
    render(createElement(HomePlans, { initial: null, copy: en.pricing, locale: "en" }));
    expect(screen.getByText(en.pricing.comingSoon)).toBeTruthy();
  });
});

describe("the order's journey", () => {
  const ar = getDictionary("ar");
  const phone = (container: HTMLElement) => container.querySelector<HTMLElement>(".zm-jph")!;
  const open = (name: string) => fireEvent.click(screen.getByRole("button", { name: new RegExp(name) }));

  it("fills the confirmation queue: its three counts, the order on the call and three more", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    open(en.journey.steps[2].title);
    const screenText = phone(container).textContent ?? "";
    for (const count of en.journey.demo.counts) expect(screenText).toContain(`${count.value}${count.label}`);
    expect(phone(container).querySelectorAll(".zm-qcount > span")).toHaveLength(3);
    expect(phone(container).querySelector(".zm-q:not(.zm-q--slim)")?.textContent).toContain(en.journey.demo.orderNumber);
    const next = [...phone(container).querySelectorAll<HTMLElement>(".zm-q--slim")];
    expect(next.map((card) => card.querySelector("b")?.textContent)).toEqual(["Order 1043", "Order 1044", "Order 1045"]);
    // One after the other: each waits a little longer.
    expect(next.map((card) => card.style.getPropertyValue("--k"))).toEqual(["0", "1", "2"]);
  });

  it("gives the shipment its courier, the sum to collect, the address, the code and the road", () => {
    const { container } = render(createElement(OrderJourney, { copy: ar.journey, locale: "ar" }));
    open(ar.journey.steps[3].title);
    const screenText = phone(container).textContent ?? "";
    const { courier, collect, deliverTo, statuses, statusTimes } = ar.journey.demo;
    const due = { label: collect, value: formatPrice(SAMPLE_ORDER.price * 100, "EGP", "ar") };
    for (const line of [courier, due, deliverTo]) expect(screenText).toContain(`${line.label}${line.value}`);
    expect(screenText).toContain("ZM-20481-EG");
    expect([...phone(container).querySelectorAll(".zm-tl li")].map((li) => li.textContent)).toEqual(statuses.map((status, k) => `${status}${statusTimes[k]}`));
  });

  it("draws the profit with the week's seven bars and how the week went", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    open(en.journey.steps[4].title);
    const bars = [...phone(container).querySelectorAll<HTMLElement>(".zm-bars i")];
    expect(bars).toHaveLength(7);
    expect(bars.every((bar) => /^\d+%$/.test(bar.style.getPropertyValue("--h")))).toBe(true);
    expect(phone(container).textContent).toContain(`${en.journey.demo.week.label}${en.journey.demo.week.value}`);
  });

  it("keeps the phone's tab bar on every screen, the first tab open, and the phone out of the reading order", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    for (const step of en.journey.steps) {
      open(step.title);
      const tabs = [...phone(container).querySelectorAll(".zm-tabbar > i")];
      expect(tabs).toHaveLength(4);
      expect(tabs.map((tab) => tab.classList.contains("on"))).toEqual([true, false, false, false]);
    }
    expect(phone(container).closest("[aria-hidden]")).not.toBeNull();
  });

  it("says at each step what it does to the order's money, with every figure filled in", () => {
    const { container } = render(createElement(OrderJourney, { copy: en.journey, locale: "en" }));
    const lines = [...container.querySelectorAll(".zm-js p em")].map((line) => line.textContent ?? "");
    expect(lines).toHaveLength(5);
    expect(lines.join(" ")).not.toMatch(/[{}]/);
    expect(lines[4]).toContain(formatPrice(ORDER_PROFIT * 100, "EGP", "en"));
  });

  it("adds the order up under the road, on the server's own lines, and says what a refusal costs", () => {
    const { container } = render(createElement(OrderSum, { copy: en.journey, locale: "en" }));
    const lines = [...container.querySelectorAll(".zm-osum > div")].map((line) => line.className);
    expect(lines).toEqual(ORDER_LINES.map((line) => line.id));
    expect(container.querySelector(".zm-osum .profit dd")?.textContent).toBe(formatPrice(ORDER_PROFIT * 100, "EGP", "en"));
    expect(container.querySelector(".zm-oback")?.textContent).toContain(formatPrice(ORDER_RETURN_LOSS * 100, "EGP", "en"));
    expect(container.textContent).not.toMatch(/[{}]/);
  });

  it("writes every word of the drawings in both languages", () => {
    const keys = (value: unknown): string[] =>
      value && typeof value === "object" ? Object.entries(value).flatMap(([key, inner]) => [key, ...keys(inner).map((k) => `${key}.${k}`)]) : [];
    expect(keys(ar.journey.demo)).toEqual(keys(en.journey.demo));
  });
});

describe("the store to try", () => {
  const lab = en.lab;

  it("wears the visitor's name and colour, and turns its picture round", () => {
    const { container } = render(createElement(StoreLab, { copy: lab, locale: "en" }));
    const name = () => container.querySelector(".zm-shop-bar b")?.textContent;
    expect(name()).toBe(lab.namePlaceholder);
    fireEvent.change(screen.getByRole("textbox", { name: lab.nameLabel }), { target: { value: "  Sara's shop " } });
    expect(name()).toBe("Sara's shop");
    const ground = container.querySelector<HTMLElement>(".zm-lab-r")!;
    const before = ground.style.getPropertyValue("--shop");
    fireEvent.click(screen.getByRole("radio", { name: lab.colours.green }));
    expect(ground.style.getPropertyValue("--shop")).not.toBe(before);
    fireEvent.click(screen.getByRole("button", { name: lab.flip }));
    expect(container.querySelector(".zm-shop-item")?.classList.contains("is-flipped")).toBe(true);
  });

  it("turns into its own checkout and back, keeping one of the two in reach", () => {
    const { container } = render(createElement(StoreLab, { copy: lab, locale: "en" }));
    const shown = () => [".zm-shop-item", ".zm-shop-pay"].map((part) => container.querySelector<HTMLElement>(part)!.dataset.shown);
    expect(shown()).toEqual(["true", "false"]);
    fireEvent.click(screen.getByRole("button", { name: lab.buy }));
    expect(shown()).toEqual(["false", "true"]);
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(lab.pay.methods.instapay.title) }));
    expect(container.querySelector(".zm-shop-pay .how [data-shown='true']")?.textContent).toBe(lab.pay.methods.instapay.body);
    fireEvent.click(screen.getByRole("button", { name: lab.pay.back }));
    expect(shown()).toEqual(["true", "false"]);
  });
});

describe("what a store is joined to", () => {
  it("answers for one tool at a time, all six in the HTML", () => {
    const { container } = render(createElement(ConnectTools, { copy: en.connect }));
    const open = () => [...container.querySelectorAll<HTMLElement>(".zm-hub-say > div")].map((say) => say.dataset.shown);
    expect(open()).toEqual(["true", "false", "false", "false", "false", "false"]);
    fireEvent.click(screen.getByRole("button", { name: en.connect.tools[3].name }));
    expect(open().indexOf("true")).toBe(3);
    expect(open().filter((shown) => shown === "true")).toHaveLength(1);
  });

  it("shows the chat of the request chosen, with its figures filled in", () => {
    const { container } = render(createElement(AskStore, { copy: en.connect.assistant, exampleLabel: en.connect.exampleLabel, locale: "en" }));
    expect(container.textContent).not.toMatch(/[{}]/);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.connect.assistant.tasks.sales.title) }));
    const shown = container.querySelectorAll<HTMLElement>(".talks [data-shown='true']");
    expect(shown).toHaveLength(1);
    expect(shown[0].textContent).toContain(en.connect.assistant.tasks.sales.reply);
  });

  it("names the plans that have the chat only where some have it and some have not", () => {
    const having = (features: PublicOffer["plans"][number]["features"][]) => ({ ...offer, plans: features.map((list, i) => ({ ...offer.plans[0], name: `Plan ${i + 1}`, features: list })) });
    expect(plansWith(having([["funnels"], ["api_access"], ["api_access"]]), "api_access", "en")).toBe("Plan 2 and Plan 3");
    expect(plansWith(having([["api_access"], ["api_access"]]), "api_access", "en")).toBeNull();
    expect(plansWith(null, "api_access", "en")).toBeNull();
  });
});

describe("the dashboard's screens", () => {
  it("come in the page's two themes, the first screen alone until another is opened", () => {
    const { container } = render(createElement(DashboardShow, { copy: en.dashboard, locale: "en" }));
    const pictures = [...container.querySelectorAll<HTMLImageElement>(".zm-dview img")];
    expect(pictures).toHaveLength(8);
    expect(pictures.filter((picture) => !picture.hidden).map((picture) => picture.className)).toEqual(["is-light on", "is-dark on"]);
  });
});

describe("the home page's header", () => {
  const renderHeader = () => render(createElement(I18nProvider, { value: { locale: "en", dir: "ltr", dict: { nav: en.nav } } }, createElement(HomeHeader)));

  it("links each section by the id the other pages' header uses", () => {
    renderHeader();
    const nav = screen.getAllByRole("navigation", { name: en.nav.primaryLabel })[0];
    expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["#templates", "#benefits", "#how", "#integrations", "#pricing", "#faq"]);
    expect([...nav.querySelectorAll("a")].every((a) => a.dataset.nav === a.getAttribute("href")!.slice(1))).toBe(true);
  });

  it("opens its sheet from the menu button and closes it on Escape", () => {
    renderHeader();
    const menu = screen.getByRole("button", { name: en.nav.openMenu });
    fireEvent.click(menu);
    expect(menu.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(menu.getAttribute("aria-controls")!)!.hidden).toBe(false);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: en.nav.openMenu }).getAttribute("aria-expanded")).toBe("false");
  });
});

describe("the stores gallery", () => {
  it("shows the first six, every store on asking, and a kind on its own", () => {
    const { container } = render(createElement(StoreShowcase, { copy: en.templates, locale: "en" }));
    const shown = () => container.querySelectorAll(".zm-sgrid > li:not([hidden])").length;
    expect(container.querySelectorAll(".zm-sgrid > li")).toHaveLength(GALLERY.length);
    expect(shown()).toBe(GALLERY_FIRST);
    fireEvent.click(screen.getByRole("button", { name: en.templates.showAll.replace("{n}", String(GALLERY.length)) }));
    expect(shown()).toBe(GALLERY.length);
    fireEvent.click(screen.getByRole("button", { name: new RegExp(en.templates.kinds.food) }));
    expect(shown()).toBe(GALLERY.filter((store) => store.kind === "food").length);
  });

  it("links each card to the store's whole page, for a reader without script", () => {
    render(createElement(StoreShowcase, { copy: en.templates, locale: "en" }));
    const first = screen.getAllByRole("link", { name: en.templates.view })[0];
    expect(first.getAttribute("href")).toBe(`/stores/full/look-${GALLERY[0].look}-en-desk.webp`);
  });
});

describe("the store viewer", () => {
  const open = (look: string) => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    const at = GALLERY.findIndex((store) => store.look === look);
    return render(createElement(StoreViewer, { copy: en.templates, locale: "en", list: [at], at, onMove() {}, onClose() {} })).container;
  };

  it("leads to a merchant's own store, and does not offer it as a template", () => {
    const text = open("26");
    expect(text.querySelector('a[target="_blank"]')?.getAttribute("href")).toBe(`https://${LIVE_STORES["26"].host}`);
    expect(text.textContent).toContain(en.templates.liveBadge);
    expect(text.textContent).not.toContain(en.templates.useTemplate);
  });

  it("offers a template to start with", () => {
    const text = open("19");
    expect(text.querySelector('a[target="_blank"]')).toBeNull();
    expect(text.textContent).toContain(en.templates.useTemplate);
  });
});

describe("the questions", () => {
  it("are native disclosures, one open at a time, the first open", () => {
    const { container } = render(createElement(HomeFaq, { copy: en.faq, locale: "en" }));
    const details = [...container.querySelectorAll("details")];
    expect(details).toHaveLength(en.faq.items.length);
    expect(new Set(details.map((d) => d.getAttribute("name")))).toEqual(new Set(["zm-faq"]));
    expect(details.map((d) => d.open)).toEqual(details.map((_, i) => i === 0));
  });
});

describe("the home page's motion", () => {
  type Entry = { target: Element; isIntersecting: boolean };
  let observers: { cb: (entries: Entry[]) => void; observed: Element[] }[];

  beforeEach(() => {
    observers = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observed: Element[] = [];
        cb: (entries: Entry[]) => void;
        constructor(cb: (entries: Entry[]) => void) {
          this.cb = cb;
          observers.push(this);
        }
        observe(el: Element) {
          this.observed.push(el);
        }
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal("requestIdleCallback", (fn: () => void) => {
      fn();
      return 1;
    });
    vi.stubGlobal("cancelIdleCallback", () => {});
  });

  const page = () => {
    document.body.innerHTML = `<div class="zm"><section class="zm-sec"><p class="rv" id="up"></p><p class="rv" id="down"></p><a class="zm-btn" data-mag id="mag" href="#"></a></section></div>`;
    const at = (id: string, top: number) =>
      vi.spyOn(document.getElementById(id)!, "getBoundingClientRect").mockReturnValue({ top, bottom: top + 40, left: 100, right: 300, width: 200, height: 40, x: 100, y: top, toJSON() {} } as DOMRect);
    at("up", 100);
    at("down", 5000);
    at("mag", 200);
  };

  it("shows at once what is on screen, and reveals the rest as it comes into view", () => {
    page();
    render(createElement(HomeEffects));
    expect(document.documentElement.classList.contains("zm-fx")).toBe(true);
    expect(document.getElementById("up")!.classList.contains("is-in")).toBe(true);
    expect(document.getElementById("down")!.classList.contains("is-in")).toBe(false);
    act(() => observers[0].cb([{ target: document.getElementById("down")!, isIntersecting: true }]));
    expect(document.getElementById("down")!.classList.contains("is-in")).toBe(true);
  });

  it("moves nothing for someone who asked for less motion", () => {
    media["(prefers-reduced-motion: reduce)"] = true;
    media["(hover: hover) and (pointer: fine)"] = true;
    page();
    render(createElement(HomeEffects));
    expect(document.documentElement.classList.contains("zm-fx")).toBe(false);
    expect(observers[0].observed.some((el) => el.id === "mag")).toBe(false);
  });

  it("lets a button follow a mouse a few pixels at most", async () => {
    media["(hover: hover) and (pointer: fine)"] = true;
    page();
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
      fn(0);
      return 1;
    });
    render(createElement(HomeEffects));
    const mag = document.getElementById("mag")!;
    act(() => observers[0].cb([{ target: mag, isIntersecting: true }]));
    const move = new MouseEvent("pointermove", { clientX: 260, clientY: 230 }) as MouseEvent & { pointerType: string };
    Object.defineProperty(move, "pointerType", { value: "mouse" });
    window.dispatchEvent(move);
    await waitFor(() => expect(mag.style.translate).not.toBe(""));
    const [x, y] = mag.style.translate.split(" ").map((v) => Math.abs(parseFloat(v)));
    expect(x).toBeLessThanOrEqual(4);
    expect(y).toBeLessThanOrEqual(3);
  });
});
