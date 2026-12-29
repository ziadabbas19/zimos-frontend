import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { getDictionary } from "@/i18n/dictionaries";
import { fill, formatMonths, formatOrderCount, formatPrice } from "@/lib/format";
import type { PayPerOrderPlan, PublicPlan } from "@/lib/plan-offer";
import { PlanCards, monthsPaid } from "./plan-cards";

/**
 * The plans (plan-cards.tsx, pay-per-order.tsx, plan-compare.tsx): everything
 * said of one is worked out from what the API sends — its prices and what a
 * year saves, its limits, whom it suits, its fee and when it is taken — and
 * never from a number, a name or a place of the page's own.
 */

const plan = (id: string, over: Partial<PublicPlan> = {}): PublicPlan => ({
  id,
  name: `Plan ${id}`,
  currency: "EGP",
  monthlyPrice: 29900,
  yearlyPrice: 299000,
  trialDays: 0,
  maxStores: 1,
  maxFunnelsPerMonth: null,
  softOrderQuota: null,
  features: [],
  ...over,
});

const PPO: PayPerOrderPlan = { id: "ppo-1", name: "PAYG 1", currency: "EGP", feePerOrder: 500, freeOrders: 10, feeChargedAt: "confirmation", feeGivenBack: false };
const THREE = [plan("a"), plan("b", { monthlyPrice: 49900, yearlyPrice: 499000 }), plan("c", { monthlyPrice: 99900, yearlyPrice: 999000 })];

function renderCards(
  locale: "ar" | "en",
  payPerOrder: PayPerOrderPlan | null = null,
  { plans = THREE, whole = false }: { plans?: PublicPlan[]; whole?: boolean } = {},
) {
  const { pricing } = getDictionary(locale);
  return render(<PlanCards plans={plans} payPerOrder={payPerOrder} copy={pricing} locale={locale} idPrefix="t" headingLevel={2} whole={whole} />);
}

const card = (name: string) => screen.getByRole("listitem", { name });
const perOrder = (locale: "ar" | "en") => screen.getByRole("region", { name: getDictionary(locale).pricing.payPerOrder.name });
/** Intl puts a no-break space in a price. */
const plain = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ").trim();

afterEach(cleanup);

describe("a plan", () => {
  it("says whom it suits by what it holds: one person, a team, several stores", () => {
    const { suits } = getDictionary("en").pricing;
    renderCards("en", null, {
      plans: [
        plan("a", { maxStores: null }),
        plan("b", { features: ["staff_accounts"], maxStores: 3 }),
        plan("c", { features: ["staff_accounts"], maxStores: null }),
      ],
    });
    expect(within(card("Plan a")).getByText(suits.solo)).toBeTruthy();
    expect(within(card("Plan b")).getByText(suits.team)).toBeTruthy();
    expect(within(card("Plan c")).getByText(suits.group)).toBeTruthy();
  });

  it("shows its limits as the API sends them, none as unlimited", () => {
    const { storesNote } = getDictionary("en").pricing;
    renderCards("en", null, { plans: [plan("a", { maxStores: 3, maxFunnelsPerMonth: 20, softOrderQuota: null }), plan("b", { maxStores: 1, softOrderQuota: 1000 })] });
    const limits = (name: string) => [...card(name).querySelectorAll(".zp-limits dd")].map((dd) => dd.textContent);
    // More stores are more subscriptions, and it says so where it counts them.
    expect(limits("Plan a")).toEqual(["Unlimited", "20", "3", storesNote]);
    expect(limits("Plan b")).toEqual(["1,000", "Unlimited", "1"]);
  });

  it("lists only what it adds to the plan before it, when it holds all of that one's", () => {
    const { features, includes, includesMore, everyPlan } = getDictionary("en").pricing;
    renderCards("en", null, {
      plans: [
        plan("a", { features: ["funnels", "custom_domain"] }),
        plan("b", { features: ["funnels", "custom_domain", "loyalty"] }),
        // Not everything of the one before it: its own list in full.
        plan("c", { features: ["funnels", "reviews"] }),
      ],
    });
    const listed = (name: string) => [...card(name).querySelectorAll(".zp-has li > span")].map((name) => name.firstChild!.textContent!.trim());
    expect(within(card("Plan a")).getByText(includes)).toBeTruthy();
    expect(listed("Plan a")).toEqual([...everyPlan, features.funnels, features.custom_domain]);
    expect(within(card("Plan b")).getByText(fill(includesMore, { plan: "Plan a" }))).toBeTruthy();
    expect(listed("Plan b")).toEqual([features.loyalty]);
    expect(listed("Plan c")).toEqual([...everyPlan, features.funnels, features.reviews]);
  });

  it("opens and folds on a phone, the first one open, and is in the HTML either way", () => {
    const { details } = getDictionary("en").pricing;
    renderCards("en");
    const fold = (name: string) => within(card(name)).getByRole("button", { name: fill(details, { plan: name }) });
    expect(["Plan a", "Plan b", "Plan c"].map((name) => fold(name).getAttribute("aria-expanded"))).toEqual(["true", "false", "false"]);
    fireEvent.click(fold("Plan b"));
    expect(fold("Plan b").getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(fold("Plan c").getAttribute("aria-controls")!)!.querySelector(".zp-limits")).not.toBeNull();
  });

  it("goes to the sign-up with the plan and the cycle chosen", () => {
    renderCards("en");
    const hrefs = [...card("Plan b").querySelectorAll(".zp-buy a")].map((a) => [a.textContent, new URL(a.getAttribute("href")!).search]);
    expect(hrefs).toEqual([
      ["Choose Plan b", "?plan=b&cycle=monthly"],
      ["Choose Plan b", "?plan=b&cycle=yearly"],
    ]);
  });

  it("is never called the popular one, by its place or otherwise", () => {
    for (const locale of ["ar", "en"] as const) {
      const { container, unmount } = renderCards(locale, PPO, { whole: true });
      expect(container.textContent).not.toMatch(/most popular|best value|recommended|الأكثر طلب|الأفضل قيمة|ننصح/i);
      unmount();
    }
  });

  it("has a trial in it only when the console gives it one", () => {
    renderCards("en", null, { plans: [plan("a"), plan("b", { trialDays: 14 })] });
    expect(card("Plan a").textContent).not.toMatch(/trial/i);
    expect(within(card("Plan b")).getByText("14-day free trial")).toBeTruthy();
  });

  it("that is free says so, with one button", () => {
    renderCards("en", null, { plans: [plan("a", { monthlyPrice: 0, yearlyPrice: 0 }), plan("b")] });
    expect(within(card("Plan a")).getByText("Free")).toBeTruthy();
    expect(within(card("Plan a")).getAllByRole("link")).toHaveLength(1);
  });
});

/**
 * Both cycles are in the HTML and the switch is CSS (plans.css), so jsdom
 * shows the two blocks: `.zp-m` and `.zp-y`.
 */
describe("the yearly price", () => {
  const yearly = (name: string) => card(name).querySelector<HTMLElement>(".zp-price .zp-y")!;
  const monthly = (name: string) => card(name).querySelector<HTMLElement>(".zp-price .zp-m")!;

  it("says what it comes to a month and what a year saves, from the plan's own prices", () => {
    renderCards("en", null, { plans: [plan("a", { monthlyPrice: 51900, yearlyPrice: 519000 })] });
    expect(yearly("Plan a").querySelector("strong")?.textContent).toBe("5,190");
    // 5,190 over twelve is 432.50: "about", to the pound.
    expect(plain(yearly("Plan a").textContent)).toContain(plain(`About ${formatPrice(43300, "EGP", "en")} a month`));
    // Twelve payments of 519 less the year's 5,190.
    expect(plain(yearly("Plan a").querySelector(".zp-saves")?.textContent)).toBe(plain(`You save ${formatPrice(103800, "EGP", "en")}`));
    expect(monthly("Plan a").querySelector("strong")?.textContent).toBe("519");
    expect(monthly("Plan a").textContent).not.toMatch(/save/i);
  });

  it("follows the prices when the console changes them, and says no saving when there is none", () => {
    renderCards("ar", null, {
      plans: [plan("a", { monthlyPrice: 50000, yearlyPrice: 540000 }), plan("b", { monthlyPrice: 10000, yearlyPrice: 120000 })],
    });
    expect(plain(yearly("Plan a").querySelector(".zp-saves")?.textContent)).toBe(plain(`توفر ${formatPrice(60000, "EGP", "ar")}`));
    expect(yearly("Plan b").querySelector(".zp-saves")).toBeNull();
  });

  it("puts on the switch the months paid for, or the largest saving when the plans differ, or nothing when none saves", () => {
    const onSwitch = () => plain(screen.getByRole("radio", { name: /^Yearly/ }).closest("label")!.textContent);
    renderCards("en");
    expect(onSwitch()).toBe("Yearly pay 10 months, use 12");
    cleanup();
    const differ = [plan("a"), plan("b", { monthlyPrice: 50000, yearlyPrice: 550000 })];
    expect(monthsPaid(differ)).toBeNull();
    renderCards("en", null, { plans: differ });
    expect(onSwitch()).toBe(plain(`Yearly save up to ${formatPrice(59800, "EGP", "en")}`));
    cleanup();
    renderCards("en", null, { plans: [plan("a", { monthlyPrice: 10000, yearlyPrice: 120000 })] });
    expect(onSwitch()).toBe("Yearly");
  });

  it("has no switch when no plan is sold by the year", () => {
    renderCards("en", null, { plans: [plan("a", { yearlyPrice: 0 })] });
    expect(screen.queryByRole("radio")).toBeNull();
    expect(card("Plan a").querySelector(".zp-y")).toBeNull();
  });

  it.each([["ar"], ["en"]] as const)("is written with no number of the page's own (%s)", (locale) => {
    const { yearly: word, yearlySave, yearlyMonth, yearlySaving, orYearly, everyPlan } = getDictionary(locale).pricing;
    for (const text of [word, yearlySave, yearlyMonth, yearlySaving, orYearly, ...everyPlan]) {
      expect(text).not.toMatch(/[0-9٠-٩]/);
      expect(text).not.toMatch(/مجان|free/i);
    }
  });
});

describe("the pay-per-order plan", () => {
  it("stands under the plans with its fee and its free orders, named by the site and not by the console", () => {
    const { container } = renderCards("ar", PPO);
    const panel = perOrder("ar");
    expect(container.querySelector(".zp-plans")!.compareDocumentPosition(panel)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(within(panel).getByRole("heading", { level: 2, name: "الدفع لكل طلب" })).toBeTruthy();
    expect(panel.textContent).not.toContain("PAYG");
    expect(panel.querySelector(".zp-order__what strong")?.textContent).toBe("5");
    expect(within(panel).getByText("أول 10 طلبات مجانا")).toBeTruthy();
  });

  it("follows the console's free orders when they change, and says nothing of them when there are none", () => {
    const { unmount } = renderCards("en", { ...PPO, freeOrders: 3 });
    expect(within(perOrder("en")).getByText("Your first 3 orders free")).toBeTruthy();
    unmount();
    renderCards("en", { ...PPO, freeOrders: 0 });
    expect(perOrder("en").textContent).not.toMatch(/free/i);
  });

  it("says when the fee is taken as the API does", () => {
    const { body } = getDictionary("en").pricing.payPerOrder.charge;
    const cases = [
      [{}, body.confirmation],
      [{ feeChargedAt: "placement", feeGivenBack: false }, body.arrival],
      [{ feeChargedAt: "placement", feeGivenBack: true }, body.placement],
    ] as const;
    expect(new Set(cases.map(([, text]) => text)).size).toBe(3);
    for (const [over, text] of cases) {
      const { unmount } = renderCards("en", { ...PPO, ...over });
      expect(within(perOrder("en")).getByText(plain(text))).toBeTruthy();
      unmount();
    }
  });

  it("goes to the same sign-up as the other plans, naming this one", () => {
    renderCards("en", PPO);
    expect(within(perOrder("en")).getByRole("link").getAttribute("href")).toBe("https://app.zimos.co/register?plan=ppo-1");
  });

  it("is not there when the API sends none (inactive, or hidden from sign-up)", () => {
    const { container } = renderCards("ar");
    expect(container.querySelector(".zp-order")).toBeNull();
    expect(container.textContent).not.toMatch(/لكل طلب|عن كل طلب/);
  });

  it.each([["ar"], ["en"]] as const)("is written with no number of the page's own, and nothing not built (%s)", (locale) => {
    const strings = (value: unknown): string[] =>
      typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];
    const { pricing, service } = getDictionary(locale);
    for (const text of [...strings(pricing.payPerOrder), ...strings(service)]) {
      expect(text).not.toMatch(/[0-9٠-٩]/);
      expect(text).not.toMatch(/Shopify|شوبيفاي|\bAI\b|ذكاء اصطناعي/i);
    }
  });
});

describe("what the pricing page adds (`whole`)", () => {
  it("is not on the home page's cards", () => {
    const { container } = renderCards("en", PPO);
    expect(container.querySelector('.zp-cost, .zp-compare, input[type="range"]')).toBeNull();
  });

  it("counts what a number of orders comes to beside each plan's price", () => {
    renderCards("en", PPO, { whole: true });
    const { cost } = getDictionary("en").pricing.payPerOrder;
    const slider = within(perOrder("en")).getByRole("slider", { name: cost.orders });
    fireEvent.change(slider, { target: { value: "100" } });
    const rows = within(screen.getByRole("list", { name: cost.barsLabel })).getAllByRole("listitem");
    // EGP 5 an order for 100 orders, then the plans by the month.
    expect(rows.map((row) => plain(row.querySelector("b")!.textContent))).toEqual(["EGP 500", "EGP 299", "EGP 499", "EGP 999"]);
    // 299 / 5 rounded up: the order at which it costs what the cheapest plan does.
    const under = fill(getDictionary("en").pricing.payPerOrder.under, { plan: "Plan a", n: formatOrderCount(60, "en") });
    expect(plain(perOrder("en").textContent)).toContain(plain(under));
    expect(plain(perOrder("en").textContent)).toContain(plain(cost.note));
  });

  it("sets the plans side by side, every feature one of them has on a line", () => {
    const { features, compare, stores } = getDictionary("en").pricing;
    renderCards("en", null, {
      whole: true,
      plans: [plan("a", { features: ["funnels"] }), plan("b", { features: ["funnels", "loyalty"], maxStores: 3 })],
    });
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("columnheader").map((th) => th.textContent)).toEqual([compare.line, "Plan a", "Plan b"]);
    const line = (name: string) => within(within(table).getByRole("row", { name: new RegExp(`^${name}(?! a month)`) })).getAllByRole("cell").map((td) => plain(td.textContent));
    // The currency is said once, in the line's name.
    expect(line("Price by the month \\(EGP\\)")).toEqual(["299", "299"]);
    expect(line("Price by the year \\(EGP\\)")).toEqual(["2,990", "2,990"]);
    expect(line(stores)).toEqual(["1", "3"]);
    expect(line(features.funnels)).toEqual([compare.yes, compare.yes]);
    expect(line(features.loyalty)).toEqual([`–${compare.no}`, compare.yes]);
  });
});

describe("formatMonths", () => {
  it.each([
    ["ar", 1, "شهرا واحدا"],
    ["ar", 2, "شهرين"],
    ["ar", 10, "10 أشهر"],
    ["ar", 11, "11 شهرا"],
    ["en", 10, "10 months"],
  ] as const)("%s, %i", (locale, count, text) => {
    expect(plain(formatMonths(count, locale))).toBe(text);
  });
});

describe("formatOrderCount", () => {
  it.each([
    [1, "طلب"],
    [2, "طلبين"],
    [3, "3 طلبات"],
    [10, "10 طلبات"],
    [11, "11 طلبا"],
    [99, "99 طلبا"],
    [100, "100 طلب"],
    [103, "103 طلبات"],
  ])("%i in Arabic, after أول", (count, text) => {
    expect(formatOrderCount(count, "ar")).toBe(text);
  });

  it("says order or orders in English", () => {
    expect(formatOrderCount(1, "en")).toBe("order");
    expect(formatOrderCount(10, "en")).toBe("10 orders");
  });
});
