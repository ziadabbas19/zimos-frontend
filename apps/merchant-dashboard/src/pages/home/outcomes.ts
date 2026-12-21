import type { OrderPipeline, OrderStage } from "@store-builder/api-client";

/** Where an order ended, or that it has not yet. */
export type Outcome = "delivered" | "returned" | "cancelled" | "open";
export const OUTCOMES: Outcome[] = ["delivered", "returned", "cancelled", "open"];

/** The stages of an order still being worked on, in the order it goes through them. */
export const OPEN_STAGES: OrderStage[] = ["awaiting_payment", "pending_confirmation", "needs_follow_up", "ready_to_ship", "shipped", "out_for_delivery", "delivery_failed"];

/**
 * An order is in one stage, so the four add up to every order there is. One
 * still waiting to be paid online is not counted: the analytics do not call it
 * an order until the money arrives.
 */
export function outcomesOf(pipeline: OrderPipeline): Record<Outcome, number> {
  const { delivered, returned, cancelled } = pipeline.stages;
  return { delivered, returned, cancelled, open: OPEN_STAGES.reduce((sum, stage) => (stage === "awaiting_payment" ? sum : sum + (pipeline.stages[stage] ?? 0)), 0) };
}

/**
 * The counts as shares of a hundred that add up to exactly a hundred: rounded
 * down, then the ones left over go to the largest remainders. None of them all
 * is all zeros.
 */
export function outOfHundred(counts: number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total <= 0) return counts.map(() => 0);
  const exact = counts.map((count) => (count / total) * 100);
  const shares = exact.map(Math.floor);
  const left = 100 - shares.reduce((sum, share) => sum + share, 0);
  exact
    .map((value, index) => ({ index, rest: value - shares[index] }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, left)
    .forEach(({ index }) => (shares[index] += 1));
  return shares;
}
