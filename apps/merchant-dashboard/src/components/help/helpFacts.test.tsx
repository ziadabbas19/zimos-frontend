import { beforeEach, describe, expect, it } from "vitest";
import type { Order, OrderPipeline } from "@store-builder/api-client";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { api, fake } from "@/test/mocks";
import { factAsked, readFact, type Fact } from "./helpFacts";

const store = { id: "ws_1", role: "owner", permissions: ["*"] };
const read = (typed: string, locale: "en" | "ar" = "en") => readFact(factAsked(typed)!, store, locale, "Open the page");

const metric = (value: number | null, previous: number | null = null) => ({ value, previous });
const overview = {
  currency: "EGP",
  metrics: { sales: metric(150000, 100000), orders: metric(3, 2), visits: metric(200, 400), conversionRate: metric(1.5), confirmationRate: metric(80, 70), deliveryRate: metric(null) },
  topProducts: [{ productId: "p1", name: "Blue shirt", quantity: 4, sales: 80000 }],
};

beforeEach(() => {
  localStorage.setItem("zimos.locale", "en");
  // A role that may not read the queue, unless a test says otherwise.
  api.getConfirmationQueueCounts.mockRejectedValue(new Error("403"));
  api.getOrderPipeline.mockResolvedValue(fake<OrderPipeline>({ stages: { pending_confirmation: 7, ready_to_ship: 0 }, total: 30 }));
});

describe("factAsked", () => {
  it.each([
    ["بعت بكام النهاردة", "sales", "today"],
    ["مبيعاتي امبارح", "sales", "yesterday"],
    ["كيف مبيعاتي هذا الأسبوع مقارنة بالأسبوع الماضي؟", "sales", "7d"],
    ["How are my sales this week compared with last week?", "sales", "7d"],
    ["كام اوردر جه النهارده", "orders", "today"],
    ["كام زائر دخل الشهر ده", "visits", "30d"],
    ["ايه اكتر منتج بيتباع", "best", "30d"],
    ["Which products sell best this month?", "best", "30d"],
    ["نسبة التاكيد عندي كام", "confirmationRate", "30d"],
    ["عندي كام طلب", "pipeline", undefined],
    ["كام منتج عندي", "products", undefined],
    ["ايه المنتجات اللي خلصت", "soldOut", undefined],
    ["ما الذي ينقص متجري؟", "setup", undefined],
    ["What is my store still missing?", "setup", undefined],
    ["اخبار المتجر ايه", "summary", undefined],
    ["المتجر عامل ايه", "summary", undefined],
  ])("knows «%s»", (typed, kind, range) => {
    expect(factAsked(typed)).toMatchObject({ kind, ...(range ? { range } : {}) });
  });

  it.each([
    ["كام طلب مستني التأكيد", "pending_confirmation"],
    ["كم طلبًا ينتظر التأكيد؟", "pending_confirmation"],
    ["How many orders are waiting for confirmation?", "pending_confirmation"],
    ["كم طلبًا جاهزًا للشحن؟", "ready_to_ship"],
    ["كام مرتجع", "returned"],
  ])("knows the stage in «%s»", (typed, stage) => {
    expect(factAsked(typed)).toMatchObject({ kind: "stage", stage });
  });

  it.each([
    ["#1024", "1024"],
    ["طلب ١٠٢٤ فين", "1024"],
    ["اوردر رقم 1024", "1024"],
    ["order ZM-1024", "ZM-1024"],
    ["1024", "1024"],
  ])("finds the order number in «%s»", (typed, order) => {
    expect(factAsked(typed)).toMatchObject({ kind: "order", order });
  });

  it("leaves how, why and what-does-it-mean to the written answers", () => {
    for (const typed of ["ازاي ازود مبيعاتي", "المبيعات قلت ليه", "نسبة التسليم بتتحسب ازاي", "how do I confirm orders", "شحن مجاني فوق 500", "كود خصم", "ازاي اطبع 200 طلب"]) {
      expect(factAsked(typed), typed).toBeNull();
    }
  });

  it("asks the last question again over another period", () => {
    const last: Fact = { kind: "sales", range: "today" };
    expect(factAsked("وامبارح؟", last) ?? factAsked("امبارح", last)).toEqual({ kind: "sales", range: "yesterday" });
    expect(factAsked("And yesterday?", last)).toEqual({ kind: "sales", range: "yesterday" });
    expect(factAsked("وأمس؟", last)).toEqual({ kind: "sales", range: "yesterday" });
    expect(factAsked("And yesterday?")).toBeNull();
  });
});

describe("readFact", () => {
  it("says what was sold and how it compares, with what to ask next", async () => {
    fakeBackend({ "GET /analytics/overview": { overview } });
    const answer = await read("how much did I sell today sales");
    expect(answer.text).toMatch(/1,500/);
    expect(answer.text).toMatch(/3 orders/);
    expect(answer.text).toMatch(/Up 50%/);
    expect(answer.links).toEqual([{ label: "Open the page", to: "/analytics" }]);
    // Every question it offers is one the chat can answer.
    for (const next of answer.next) expect(factAsked(next, { kind: "sales", range: "today" }), next).not.toBeNull();
  });

  it("counts a stage and opens its page", async () => {
    const waiting = await read("كام طلب مستني التأكيد", "ar");
    expect(waiting.text).toMatch(/\*\*7\*\*/);
    expect(waiting.links[0].to).toBe("/confirmation-queue");
    expect((await read("How many orders are ready to ship?")).text).toMatch(/No orders are ready to ship/);
  });

  it("says the calls due now, as the menu does, and the orders waiting besides them", async () => {
    api.getConfirmationQueueCounts.mockResolvedValue(fake({ pending: 6, pendingDue: 2 }));
    const waiting = await read("How many orders are waiting for confirmation?");
    expect(waiting.text).toMatch(/\*\*2 orders\*\* to confirm now/);
    expect(waiting.text).toMatch(/not confirmed yet: 7/);
  });

  it("does not make a number up when there is nothing to count", async () => {
    fakeBackend({ "GET /analytics/overview": { overview } });
    expect((await read("my delivery rate this month")).text).toMatch(/aren't enough orders/);
  });

  it("finds an order by its number, and says so when there is none", async () => {
    fakeBackend({ "GET /search": { orders: [{ id: "o1", orderNumber: "1024", customerName: "Mona" }], products: [], customers: [], funnels: [] } });
    api.getOrder.mockResolvedValue(fake<Order>({ id: "o1", orderNumber: "1024", stage: "shipped", totalAmount: 50000, currency: "EGP" }));
    const answer = await read("#1024");
    expect(answer.text).toMatch(/shipped/);
    expect(answer.links[0].to).toBe("/orders/o1");
    fakeBackend({ "GET /search": { orders: [], products: [], customers: [], funnels: [] } });
    expect((await read("#999")).text).toMatch(/no order with the number 999/);
  });

  it("reads nothing a role does not open", async () => {
    const calls = fakeBackend({});
    const answer = await readFact({ kind: "sales", range: "today" }, { id: "ws_1", role: "order_operator", permissions: ["orders.view"] }, "en", "Open");
    expect(answer.text).toMatch(/Your role/);
    expect(callsTo(calls, "GET", "/overview")).toHaveLength(0);
  });
});
