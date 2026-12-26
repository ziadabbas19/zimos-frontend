import { useSyncExternalStore } from "react";
import type { InsightsDay, InsightsMetricKey } from "@store-builder/api-client";
import {
  IconCard,
  IconCart,
  IconConfirm,
  IconContacts,
  IconEye,
  IconHeart,
  IconOffers,
  IconOrders,
  IconPacked,
  IconPercent,
  IconReceipt,
  IconTarget,
  IconTrendDown,
  IconTrendUp,
  IconUserAdd,
  IconWallet,
  type IconComponent,
} from "@/components/icons";
import type { Locale } from "@/i18n/LocaleContext";
import { SETUP_AT } from "@/lib/appPages";

export type MetricKind = "count" | "money" | "rate";

export interface HomeMetric {
  /** The overview's own name for it (GET /analytics/overview): every one is in the answer Home reads already. */
  id: InsightsMetricKey;
  title: Record<Locale, string>;
  kind: MetricKind;
  icon: IconComponent;
  /** Its report. */
  to: string;
  /** Up is bad news. */
  inverted?: boolean;
  /** Its value on one day; null on a day with nothing to work it out from (no parcel ended, so no delivery rate). */
  day: (day: InsightsDay) => number | null;
}

const per = (part: number | undefined, whole: number | undefined, times = 1) => (part === undefined || !whole ? null : (part / whole) * times);

const DELIVERY = "/analytics?tab=delivery";
const CUSTOMERS = "/analytics?tab=customers";
const VISITS = "/analytics/web";
const LOST = "/abandoned-carts";

/** What each of Home's four numbers can be, in the order they are offered. */
export const HOME_METRICS: readonly HomeMetric[] = [
  { id: "sales", title: { en: "Total sales", ar: "إجمالي المبيعات" }, kind: "money", icon: IconWallet, to: "/analytics", day: (d) => d.sales },
  { id: "netSales", title: { en: "Net sales", ar: "صافي المبيعات" }, kind: "money", icon: IconConfirm, to: "/analytics", day: (d) => d.netSales ?? null },
  { id: "orders", title: { en: "Orders", ar: "الطلبات" }, kind: "count", icon: IconOrders, to: "/orders", day: (d) => d.orders },
  { id: "averageOrderValue", title: { en: "Average order value", ar: "متوسط قيمة الطلب" }, kind: "money", icon: IconReceipt, to: "/analytics", day: (d) => per(d.sales, d.orders) },
  { id: "conversionRate", title: { en: "Conversion rate", ar: "معدل التحويل" }, kind: "rate", icon: IconTarget, to: VISITS, day: (d) => per(d.purchases, d.visits, 100) },
  { id: "visits", title: { en: "Visits", ar: "الزيارات" }, kind: "count", icon: IconEye, to: VISITS, day: (d) => d.visits },
  { id: "netProfit", title: { en: "Net profit", ar: "صافي الربح" }, kind: "money", icon: IconTrendUp, to: "/analytics", day: (d) => d.netProfit ?? null },
  { id: "confirmationRate", title: { en: "Confirmation rate", ar: "نسبة التأكيد" }, kind: "rate", icon: IconConfirm, to: DELIVERY, day: (d) => per(d.confirmed, d.decided, 100) },
  { id: "deliveryRate", title: { en: "Delivery rate", ar: "نسبة التسليم" }, kind: "rate", icon: IconPacked, to: DELIVERY, day: (d) => per(d.delivered, d.ended, 100) },
  { id: "newCustomers", title: { en: "New customers", ar: "عملاء جدد" }, kind: "count", icon: IconUserAdd, to: CUSTOMERS, day: (d) => d.newCustomers ?? null },
  { id: "returningCustomers", title: { en: "Returning customers", ar: "عملاء عائدون" }, kind: "count", icon: IconHeart, to: CUSTOMERS, day: (d) => d.returningCustomers ?? null },
  { id: "addToCart", title: { en: "Added to cart", ar: "إضافات للسلة" }, kind: "count", icon: IconCart, to: VISITS, day: (d) => d.addToCart },
  { id: "checkouts", title: { en: "Checkouts started", ar: "بدء إتمام الطلب" }, kind: "count", icon: IconCard, to: VISITS, day: (d) => d.checkouts },
  { id: "lostOrders", title: { en: "Lost orders", ar: "طلبات ضائعة" }, kind: "count", icon: IconTrendDown, to: LOST, inverted: true, day: (d) => d.lost },
  {
    id: "lostRate",
    title: { en: "Lost order rate", ar: "نسبة الطلبات الضائعة" },
    kind: "rate",
    icon: IconPercent,
    to: LOST,
    inverted: true,
    day: (d) => per(d.lost, d.visits, 100),
  },
  { id: "crossSellAdds", title: { en: "Added from offers", ar: "إضافات من العروض" }, kind: "count", icon: IconOffers, to: SETUP_AT.offers, day: (d) => d.crossSell },
  { id: "leads", title: { en: "Leads", ar: "عملاء محتملون" }, kind: "count", icon: IconContacts, to: "/analytics", day: (d) => d.leads },
];

const BY_ID = new Map<string, HomeMetric>(HOME_METRICS.map((metric) => [metric.id, metric]));
export const metricOf = (id: InsightsMetricKey) => BY_ID.get(id)!;

export type HomeNumbers = readonly InsightsMetricKey[];

/** What a store is run by: what came in, from how many orders, how big each was, and how many visits it took. */
export const DEFAULT_NUMBERS: HomeNumbers = ["sales", "orders", "averageOrderValue", "conversionRate"];

/** `numbers` with the one at `index` turned into `next`. One that is there already changes places with it. */
export const withNumber = (numbers: HomeNumbers, index: number, next: InsightsMetricKey): HomeNumbers =>
  numbers.map((id, i) => (i === index ? next : id === next ? numbers[index] : id));

/** The stored value as four different numbers this build knows, or else the default ones. */
export function parseNumbers(stored: string | null): HomeNumbers {
  try {
    const ids: unknown = JSON.parse(stored ?? "null");
    if (Array.isArray(ids) && ids.length === DEFAULT_NUMBERS.length && new Set(ids).size === ids.length && ids.every((id) => BY_ID.has(id))) return ids;
  } catch {
    // Not ours: the default ones.
  }
  return DEFAULT_NUMBERS;
}

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  // The same store open in another tab.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** A choice this member made about Home on this device, by the name it is stored under; null when there is none. */
export function useDeviceChoice(name: string, userId: string | undefined, workspaceId: string): [string | null, (value: string) => void] {
  const key = `zimos.${name}.${userId}.${workspaceId}`;
  const stored = useSyncExternalStore(subscribe, () => readStored(key));
  const save = (value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {
      // Private mode or a full disk: nothing is kept.
    }
    listeners.forEach((listener) => listener());
  };
  return [stored, save];
}
