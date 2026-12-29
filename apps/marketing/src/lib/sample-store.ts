/**
 * The sample store behind the home page: a made-up clothing store (Nova Wear)
 * whose dashboard, storefront and orders the page's screens were captured
 * from (public/product). Its figures live here once, in whole Egyptian
 * pounds, so the words and the drawings beside a screen can only say what the
 * screen says; sample-store.test.ts checks that every sum closes.
 */

/** Its last 30 days (27 November to 27 December 2026), as Home and Real profit show them. */
export const SAMPLE_MONTH = {
  total: { orders: 432, amount: 659_760 },
  cancelled: { orders: 49, amount: 64_340 },
  returned: { orders: 62, amount: 98_030 },
  net: { orders: null, amount: 497_390 },
  /** Shipped or waiting: neither delivered nor back yet. */
  open: { orders: 50, amount: 74_440 },
  delivered: { orders: 271, amount: 422_950 },
  goods: { orders: null, amount: 184_235 },
  /** Out (23,310) and back (2,480). */
  shipping: { orders: null, amount: 25_790 },
  collection: { orders: null, amount: 8_459 },
  ads: { orders: null, amount: 69_750 },
  profit: { orders: null, amount: 134_716 },
} as const;

export type MonthLine = keyof typeof SAMPLE_MONTH;

/**
 * From total sales down to the profit: `sum` lines are what is left so far,
 * the others are what comes off it. In the order the statement reads.
 */
export const MONTH_LINES: readonly { id: MonthLine; sum: boolean }[] = [
  { id: "total", sum: true },
  { id: "cancelled", sum: false },
  { id: "returned", sum: false },
  { id: "net", sum: true },
  { id: "open", sum: false },
  { id: "delivered", sum: true },
  { id: "goods", sum: false },
  { id: "shipping", sum: false },
  { id: "collection", sum: false },
  { id: "ads", sum: false },
  { id: "profit", sum: true },
];

/**
 * The order the page follows from the ad to the profit: a phone, and no
 * clothes, for the same reason as LAB_PRICE below. It is drawn
 * (components/order-scene.tsx), and is in none of the month's sums above.
 */
export const SAMPLE_ORDER = {
  number: "ORD-217340",
  price: 79_900,
  goods: 68_000,
  packaging: 100,
  shipping: 150,
  /** What the courier keeps for collecting the cash: 1%. */
  collection: 799,
  /** The order's share of its campaign's spend. */
  ads: 1_200,
  /** What the courier charges to bring a parcel back. */
  returnShipping: 100,
} as const;

/** An order come in, over the opening's stores: an amount any of them could sell for. */
export const HERO_ORDER = 1_250;

/** What the courier transfers once it has taken its fees. */
export const ORDER_RECEIVED = SAMPLE_ORDER.price - SAMPLE_ORDER.shipping - SAMPLE_ORDER.collection;
/** What the order leaves after every cost above. */
export const ORDER_PROFIT = ORDER_RECEIVED - SAMPLE_ORDER.goods - SAMPLE_ORDER.packaging - SAMPLE_ORDER.ads;
/** What the same order costs when it comes back: the piece returns to stock, these do not. */
export const ORDER_RETURN_LOSS = SAMPLE_ORDER.shipping + SAMPLE_ORDER.returnShipping + SAMPLE_ORDER.ads;

/**
 * What the small store to try sells (components/store-lab.tsx): a phone and
 * no clothes, so the page does not read as made for clothing stores alone
 * (the owner, 2026-12-29). It is in none of the sums above.
 */
export const LAB_PRICE = SAMPLE_ORDER.price;

/**
 * The offers that go with the phone (components/growth-tools.tsx): its case at
 * a lower price for more than one (10% off two, 20% off three), the case for
 * less in the phone's own order, and a charger after it.
 */
export const SAMPLE_OFFERS = {
  cases: [450, 810, 1_080],
  caseWithPhone: 350,
  charger: { before: 1_100, now: 950 },
} as const;

/** What each of them adds to the order. */
export const OFFER_ADDS = {
  offer: SAMPLE_OFFERS.cases[1] - SAMPLE_OFFERS.cases[0],
  form: SAMPLE_OFFERS.caseWithPhone,
  after: SAMPLE_OFFERS.charger.now,
} as const;

export type OrderLine = "value" | "ads" | "goods" | "delivery" | "profit";

/**
 * The order's sum as the page tells it (components/order-journey.tsx): its
 * value, each cost as it is spent, and what is left. `from` is the step of
 * its road (content/home JOURNEY_STEPS) that an amount is known from.
 */
export const ORDER_LINES: readonly { id: OrderLine; amount: number; from: "ad" | "order" | "ship" | "deliver" | "profit" }[] = [
  { id: "value", amount: SAMPLE_ORDER.price, from: "order" },
  { id: "ads", amount: SAMPLE_ORDER.ads, from: "ad" },
  { id: "goods", amount: SAMPLE_ORDER.goods + SAMPLE_ORDER.packaging, from: "ship" },
  { id: "delivery", amount: SAMPLE_ORDER.shipping + SAMPLE_ORDER.collection, from: "deliver" },
  { id: "profit", amount: ORDER_PROFIT, from: "profit" },
];
