import { bundlesList, cartRewardsGet, type Discount } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { CART_REWARDS_ENABLED } from "@/lib/features";
import type { RunningOffers } from "./publishChecks";

const runs = (discount: Discount, now: number) =>
  discount.status === "active" && (!discount.startsAt || Date.parse(discount.startsAt) <= now) && (!discount.endsAt || Date.parse(discount.endsAt) > now);

/**
 * Whether the store gives free shipping, and any discount at all, right now:
 * codes and automatic discounts, bundles, cart rewards and the shipping
 * settings. "No" only when every one of them answered; one that failed leaves
 * it unknown (null), so the merchant is never told off by mistake.
 */
export async function loadRunningOffers(workspaceId: string): Promise<RunningOffers> {
  const quiet = <T,>(asked: Promise<T>) => asked.then((value) => value, () => null);
  const [shipping, discounts, bundles, rewards] = await Promise.all([
    quiet(apiClient.getShippingSettings(workspaceId)),
    quiet(apiClient.listDiscounts(workspaceId)),
    quiet(bundlesList(apiClient, workspaceId)),
    CART_REWARDS_ENABLED ? quiet(cartRewardsGet(apiClient, workspaceId)) : Promise.resolve({ enabled: false, tiers: [] }),
  ]);
  const active = (discounts ?? []).filter((discount) => runs(discount, Date.now()));
  const tiers = rewards?.enabled ? rewards.tiers : [];
  const settings = shipping?.settings;
  const prices = settings ? [settings.defaultRateAmount, ...Object.values(settings.governorateRates)] : [];
  const answer = (yes: boolean, all: unknown[]) => (yes ? true : all.some((part) => part === null) ? null : false);
  return {
    freeShipping: answer(
      settings?.freeShippingThresholdAmount != null || prices.includes(0) || active.some((d) => d.type === "free_shipping") || tiers.some((tier) => tier.type === "free_shipping"),
      [shipping, discounts, rewards]
    ),
    discount: answer(active.some((d) => d.type !== "free_shipping") || (bundles ?? []).some((b) => b.isActive) || tiers.some((tier) => tier.type !== "free_shipping"), [discounts, bundles, rewards]),
  };
}
