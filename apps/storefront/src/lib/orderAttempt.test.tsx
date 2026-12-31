import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClient, type CheckoutPayload } from "@store-builder/api-client";
import { registerOtpPrompt } from "./checkoutOtp";
import { getDictionary, type Locale } from "./i18n";
import type { OrderAttempt } from "./orderAttempt";
import { orderErrorMessage, placeCodOrder } from "./placeOrder";
import { placeOnlineOrder } from "./payments";
import { COUPON_FORGOTTEN, readStoredCoupon, storeCoupon } from "./storedCoupon";

// The order is saved, its answer is lost, the shopper presses again: the second
// try carries the first one's key and body, so the server returns the same order.

const guard = vi.hoisted(() => ({ n: 0 }));
vi.mock("./botGuard", () => ({ botGuardFields: async () => ({ deviceId: "device-1", captchaToken: `captcha-${++guard.n}` }) }));
const ads = vi.hoisted(() => ({ n: 0 }));
// The ad platforms' cookies land while the shopper waits: another value on every read.
vi.mock("./adMatch", () => ({ adMatchFields: () => ({ adIds: { fbp: `fbp-${++ads.n}` } }) }));

const PAYLOAD = {
  contact: { fullName: "سلمى نبيل", phone: "01012345678" },
  shippingAddress: { country: "EG", province: "C", city: "مدينة نصر", addressLine: "١٢ شارع عباس العقاد" },
  paymentMethod: "cod",
  item: { variantId: "v1", quantity: 1 },
} as unknown as CheckoutPayload;
const ORDER = { order: { id: "o1", orderNumber: "1001", totalAmount: "10000", currency: "EGP", items: [] } };

type Answer = "lost" | { status: number; code?: string } | typeof ORDER;
let sent: Array<{ key: string; body: Record<string, unknown> }>;
let answers: Answer[];
let attempt: { current: OrderAttempt | null };

const client = new ApiClient({
  baseUrl: "http://api.test",
  fetch: async (_url, init) => {
    sent.push({ key: (init.headers as Record<string, string>)["Idempotency-Key"], body: JSON.parse(String(init.body)) });
    const answer = answers.shift()!;
    if (answer === "lost") throw new TypeError("Failed to fetch");
    const [status, body] = "order" in answer ? [201, answer] : [answer.status, { error: { code: answer.code, message: "The server's own words" } }];
    return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  },
});
const place = (payload = PAYLOAD, more: object = {}) => placeCodOrder({ attempt, client, workspaceId: "w1", payload, ...more });
const keys = () => sent.map((s) => s.key);
/** What the server compares: the guard's fields and the code's proof are taken off first. */
const compared = (body: Record<string, unknown>) => ({ ...body, deviceId: undefined, captchaToken: undefined, otpToken: undefined });

beforeEach(() => {
  sent = [];
  attempt = { current: null };
});
afterEach(() => {
  registerOtpPrompt(null);
  vi.useRealTimers();
});

describe("placing the same order again", () => {
  it.each<[string, Answer]>([
    ["a lost answer", "lost"],
    ["a server error", { status: 500, code: "INTERNAL_SERVER_ERROR" }],
    ["a gateway's timeout", { status: 504 }],
    ["an order still being recorded", { status: 409, code: "IDEMPOTENCY_KEY_IN_PROGRESS" }],
  ])("after %s, sends the first try's key and body", async (_name, first) => {
    answers = [first, ORDER];
    await expect(place({ ...PAYLOAD, checkoutSessionId: "s1" })).rejects.toThrow();
    await expect(place({ ...PAYLOAD, checkoutSessionId: "s2" })).resolves.toMatchObject({ id: "o1" });
    expect(sent[1].key).toBe(sent[0].key);
    expect(compared(sent[1].body)).toEqual(compared(sent[0].body));
    // A challenge's token is spent once: the retry has its own.
    expect(sent[1].body.captchaToken).not.toBe(sent[0].body.captchaToken);
  });

  it("holds for an online payment too", async () => {
    answers = ["lost", ORDER];
    const online = () =>
      placeOnlineOrder({ attempt, client, workspaceId: "w1", basePath: "", payload: PAYLOAD, method: { id: "card", provider: "paymob", method: "card", mode: "live" } as never });
    await expect(online()).rejects.toThrow();
    await online();
    expect(sent[1].key).toBe(sent[0].key);
    expect(compared(sent[1].body)).toEqual(compared(sent[0].body));
  });

  it("is another order once the shopper changed something, the cart included", async () => {
    answers = ["lost", "lost", "lost", ORDER];
    await expect(place(PAYLOAD, { cartToken: "c1", cart: [["l1", 1]] })).rejects.toThrow();
    await expect(place(PAYLOAD, { cartToken: "c1", cart: [["l1", 2]] })).rejects.toThrow();
    await expect(place({ ...PAYLOAD, discountCode: "TEN" }, { cartToken: "c1", cart: [["l1", 2]] })).rejects.toThrow();
    await place(PAYLOAD, { cartToken: "c1", cart: [["l1", 1]] });
    expect(new Set(keys()).size).toBe(4);
  });

  it("takes a new key after a refusal, and after an order that went through", async () => {
    answers = [{ status: 409, code: "INSUFFICIENT_STOCK" }, ORDER, ORDER];
    await expect(place()).rejects.toThrow();
    await place();
    await place();
    expect(new Set(keys()).size).toBe(3);
  });

  it("takes a new key when the server is still recording long after it should have finished", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const recording = { status: 409, code: "IDEMPOTENCY_KEY_IN_PROGRESS" };
    answers = ["lost", recording, recording, ORDER];
    await expect(place()).rejects.toThrow();
    await expect(place()).rejects.toThrow();
    vi.advanceTimersByTime(3 * 60 * 1000);
    await expect(place()).rejects.toThrow();
    await place();
    expect(new Set(keys().slice(0, 3)).size).toBe(1);
    expect(keys()[3]).not.toBe(keys()[0]);
  });
});

describe("a store that asks for a phone code", () => {
  const otp = { status: 428, code: "OTP_REQUIRED" };

  it("keeps the code's proof for the retry, so no second code is asked for", async () => {
    const ask = vi.fn(async () => "proof");
    registerOtpPrompt(ask);
    answers = [otp, "lost", ORDER];
    await expect(place()).rejects.toThrow();
    await place();
    expect(ask).toHaveBeenCalledTimes(1);
    expect(sent.map((s) => s.body.otpToken)).toEqual([undefined, "proof", "proof"]);
    expect(sent[2].key).toBe(sent[1].key);
  });

  it("asked for a code after a lost answer, still sends the same order", async () => {
    registerOtpPrompt(async () => "proof");
    answers = ["lost", otp, ORDER];
    await expect(place()).rejects.toThrow();
    await place();
    expect(new Set(keys()).size).toBe(1);
  });
});

describe("what the shopper reads when the answer is lost", () => {
  it("says it is safe to press again, in every language", async () => {
    answers = ["lost"];
    const err = await place().catch((e: unknown) => e);
    const said = (["ar", "en", "fr"] as Locale[]).map((locale) => [orderErrorMessage(err, getDictionary(locale).form.errors), getDictionary(locale).form.errors.answerLost]);
    for (const [text, copy] of said) expect(text).toBe(copy);
    expect(new Set(said.map(([text]) => text)).size).toBe(3);
  });
});

describe("a code kept from a link", () => {
  const coded = { ...PAYLOAD, discountCode: "SUMMER" };

  it("is let go once an order used it, and kept by an order without it", async () => {
    storeCoupon("w1", "SUMMER");
    answers = [ORDER, ORDER];
    await place();
    expect(readStoredCoupon("w1")).toBe("SUMMER");
    await place(coded);
    expect(readStoredCoupon("w1")).toBe("");
  });

  it("is let go when it is refused for good, and kept when more items would make it work", async () => {
    storeCoupon("w1", "SUMMER");
    answers = [{ status: 422, code: "DISCOUNT_MINIMUM_NOT_MET" }, { status: 422, code: "DISCOUNT_EXPIRED" }];
    await expect(place(coded)).rejects.toThrow();
    expect(readStoredCoupon("w1")).toBe("SUMMER");
    const told = vi.fn();
    window.addEventListener(COUPON_FORGOTTEN, told);
    await expect(place(coded)).rejects.toThrow();
    window.removeEventListener(COUPON_FORGOTTEN, told);
    expect(readStoredCoupon("w1")).toBe("");
    // The open form lets go of it too, so the next press goes without it.
    expect(told).toHaveBeenCalledTimes(1);
  });
});
