import { useEffect, useState } from "react";
import { getDeliveryOdds, getOrderPictures, type DeliveryOdds, type Order } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { DELIVERY_ODDS_ENABLED } from "@/lib/features";

/** What the rows on screen add to the list: each order's delivery odds, each product's picture. */
export interface RowExtras {
  odds: ReadonlyMap<string, DeliveryOdds>;
  pictures: ReadonlyMap<string, string>;
}

const PAGE = 100;

// Kept for the session, as the list's own pages are (ordersListCache.ts): going back
// to a list shows its odds and pictures at once. The odds of an order are kept under
// its last change, so an order that moved is read again; a picture under its product.
const oddsSeen = new Map<string, DeliveryOdds | null>();
const picturesSeen = new Map<string, string | null>();
const oddsKey = (order: Order) => `${order.id}:${order.updatedAt}`;

function chunks<T>(list: readonly T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += PAGE) out.push(list.slice(i, i + PAGE));
  return out;
}

function snapshot(orders: readonly Order[]): RowExtras {
  const odds = new Map<string, DeliveryOdds>();
  const pictures = new Map<string, string>();
  for (const order of orders) {
    const o = oddsSeen.get(oddsKey(order));
    if (o) odds.set(order.id, o);
    for (const item of order.items ?? []) {
      const url = item.productId ? picturesSeen.get(item.productId) : null;
      if (url && item.productId) pictures.set(item.productId, url);
    }
  }
  return { odds, pictures };
}

/**
 * The extras of the orders on screen, asked for only for the orders not seen
 * yet: one request each for odds and pictures per hundred orders, so a next
 * page asks for its own orders only. Odds only while DELIVERY_ODDS_ENABLED.
 * A request that fails leaves those rows without the extra; the list itself
 * is never held up by them.
 */
export function useRowExtras(workspaceId: string, orders: readonly Order[]): RowExtras {
  const [extras, setExtras] = useState<RowExtras>(() => snapshot(orders));

  useEffect(() => {
    let live = true;
    const show = () => {
      if (live) setExtras(snapshot(orders));
    };
    show();
    const needOdds = DELIVERY_ODDS_ENABLED ? orders.filter((o) => !oddsSeen.has(oddsKey(o))) : [];
    const needPictures = orders.filter((o) => (o.items ?? []).some((i) => i.productId && !picturesSeen.has(i.productId)));
    const asks: Promise<unknown>[] = [];
    for (const part of chunks(needOdds)) {
      asks.push(
        getDeliveryOdds(apiClient, workspaceId, part.map((o) => o.id)).then((found) => {
          for (const o of part) oddsSeen.set(oddsKey(o), found[o.id] ?? null);
          show();
        })
      );
    }
    for (const part of chunks(needPictures)) {
      asks.push(
        getOrderPictures(apiClient, workspaceId, part.map((o) => o.id)).then((found) => {
          for (const o of part) for (const i of o.items ?? []) if (i.productId) picturesSeen.set(i.productId, found[i.productId] ?? null);
          show();
        })
      );
    }
    // A failed request: those rows go without, and the next list asks again.
    Promise.allSettled(asks);
    return () => {
      live = false;
    };
  }, [workspaceId, orders]);

  return extras;
}
