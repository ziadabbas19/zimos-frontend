/**
 * The home page's example figures, in whole Egyptian pounds, once: the words
 * and the drawings beside them can only say the same sum, and
 * sample-store.test.ts checks that it closes.
 */

/**
 * The order the page follows from the ad to the profit
 * (components/order-journey.tsx), and what the small store to try sells
 * (components/store-lab.tsx): a phone and no clothes, so the page does not
 * read as made for clothing stores alone (the owner, 2026-12-29).
 */
export const SAMPLE_ORDER = {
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

/** What the courier transfers once it has taken its fees. */
export const ORDER_RECEIVED = SAMPLE_ORDER.price - SAMPLE_ORDER.shipping - SAMPLE_ORDER.collection;
/** What the order leaves after every cost above. */
export const ORDER_PROFIT = ORDER_RECEIVED - SAMPLE_ORDER.goods - SAMPLE_ORDER.packaging - SAMPLE_ORDER.ads;
/** What the same order costs when it comes back: the phone returns to stock, these do not. */
export const ORDER_RETURN_LOSS = SAMPLE_ORDER.shipping + SAMPLE_ORDER.returnShipping + SAMPLE_ORDER.ads;

export type OrderLine = "value" | "ads" | "goods" | "delivery" | "profit";

/** The order's sum as the page tells it: its value, each cost, and what is left. */
export const ORDER_LINES: readonly { id: OrderLine; amount: number }[] = [
  { id: "value", amount: SAMPLE_ORDER.price },
  { id: "ads", amount: SAMPLE_ORDER.ads },
  { id: "goods", amount: SAMPLE_ORDER.goods + SAMPLE_ORDER.packaging },
  { id: "delivery", amount: SAMPLE_ORDER.shipping + SAMPLE_ORDER.collection },
  { id: "profit", amount: ORDER_PROFIT },
];

/** What goes with the phone: its case, for less in the phone's own order, and a charger with its price cut. */
export const SAMPLE_OFFERS = {
  case: 450,
  caseWithPhone: 350,
  charger: { before: 1_100, now: 950 },
} as const;

/** A sample store's last 30 days, as the chat in components/ask-store.tsx reads them out. */
export const SAMPLE_MONTH = { orders: 432, total: 659_760, profit: 134_716 } as const;
