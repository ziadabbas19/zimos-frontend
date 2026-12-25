import { offersSummaryGet } from "@store-builder/api-client";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { apiClient } from "@/lib/apiClient";
import { formatMoney } from "@/lib/format";
import { pluralOf } from "@/lib/plural";
import { useCachedAsync } from "@/lib/useCachedAsync";

const STRINGS = {
  en: {
    period: "Numbers are for the last {days} days.",
    statBundles: "Orders: {orders} · customers saved {amount}",
    statBumps: "{count} sold · {amount}",
    statUpsells: "{count} accepted · {amount}",
    statSubscribers: "{count} new subscribers",
    running_one: "1 running",
    running_other: "{n} running",
  },
  ar: {
    period: "الأرقام لآخر {days} يوم.",
    statBundles: "{orders} طلب · وفّر العملاء {amount}",
    statBumps: "{count} مباعة · {amount}",
    statUpsells: "{count} مقبولة · {amount}",
    statSubscribers: "{count} مشترك جديد",
    running_one: "واحد مفعّل",
    running_two: "اثنان مفعّلان",
    running_few: "{n} مفعّلة",
    running_other: "{n} مفعّلًا",
  },
} satisfies Messages;

export interface OfferNumbers {
  /** How many of the tool's offers are switched on, by the tool's page: only above zero. */
  running: Readonly<Record<string, string | undefined>>;
  /** What the tool brought in the period, by the tool's page: only when there is something to say. */
  stats: Readonly<Record<string, string | undefined>>;
  /** The period the numbers are for; none while no tool has a number. */
  note?: string;
}

const NONE: OfferNumbers = { running: {}, stats: {} };

/**
 * Each offer tool's numbers for the last 30 days and how many of its rules are
 * running, from one summary call: on the cards of the offers hub, and on the
 * apps' own cards while the library is on (pages/apps). The cards work without
 * them while they load or if they fail. Kept for the session, so coming back
 * shows them at once. `on` false asks nothing: a role that may not see them.
 */
export function useOfferNumbers(workspaceId: string | undefined, on = true): OfferNumbers {
  const t = useT(STRINGS);
  const id = on ? workspaceId : undefined;
  const s = useCachedAsync(`offers-summary:${id ?? ""}`, async () => (id ? offersSummaryGet(apiClient, id, 30) : null), [id]).data;
  if (!s) return NONE;
  const running = (count: number) => (count > 0 ? pluralOf(t, "running", count) : undefined);
  const stats = {
    "/offers/bundles": s.bundles.orders > 0 ? fmt(t.statBundles, { orders: s.bundles.orders, amount: formatMoney(s.bundles.savedAmount) }) : undefined,
    "/offers/order-bumps": s.bumps.sold > 0 ? fmt(t.statBumps, { count: s.bumps.sold, amount: formatMoney(s.bumps.revenue) }) : undefined,
    "/offers/upsells": s.upsells.accepted > 0 ? fmt(t.statUpsells, { count: s.upsells.accepted, amount: formatMoney(s.upsells.revenue) }) : undefined,
    "/offers/newsletter": s.newsletter.subscribers > 0 ? fmt(t.statSubscribers, { count: s.newsletter.subscribers }) : undefined,
  };
  return {
    running: {
      "/offers/bundles": running(s.bundles.active),
      "/offers/order-bumps": running(s.bumps.active),
      "/offers/upsells": running(s.upsells.active),
      "/offers/cross-sell": running(s.crossSell.active),
    },
    stats,
    note: Object.values(stats).some(Boolean) ? fmt(t.period, { days: s.days }) : undefined,
  };
}
