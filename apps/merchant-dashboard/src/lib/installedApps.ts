import { useEffect, useMemo, useSyncExternalStore } from "react";
import { appsInstalled, type InstalledApps } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { apiClient } from "@/lib/apiClient";
import { APPS_ENABLED } from "@/lib/features";
import { onSessionEnd } from "@/lib/requestCache";

/**
 * The features of Zimos a store can add and remove (pages/apps), each with the
 * pages it owns. A removed feature's pages leave the menus and the tabs; they
 * still open from the search and from a link, and nothing in them is deleted.
 * The ids are the server's (backend modules/apps FEATURE_APPS).
 */
export const FEATURE_APP_PAGES = {
  pos: ["/pos"],
  digital: ["/digital"],
  courses: ["/courses"],
  "shoppable-images": ["/shoppable-images"],
  blog: ["/blog"],
  reviews: ["/reviews"],
  questions: ["/questions"],
  "size-charts": ["/size-charts"],
  "stock-locations": ["/stock-locations", "/stock-transfers"],
  bundles: ["/offers/bundles"],
  combos: ["/offers/combos"],
  "cart-rewards": ["/offers/cart-rewards"],
  "order-bumps": ["/offers/order-bumps"],
  upsells: ["/offers/upsells"],
  "cross-sell": ["/offers/cross-sell"],
  "exit-popup": ["/offers/exit-popup"],
  "social-proof": ["/offers/social-proof"],
  newsletter: ["/offers/newsletter"],
  "referral-links": ["/offers/referrals"],
  "product-feed": ["/offers/feed"],
  "gift-cards": ["/gift-cards"],
  // Whichever of the four programmes the menu's entry opens on (lib/navigation REWARDS_PAGES).
  loyalty: ["/loyalty", "/loyalty/vip", "/loyalty/referrals", "/store-credit"],
  returns: ["/returns"],
  disputes: ["/disputes"],
  settlements: ["/settlements"],
  automations: ["/automations"],
  "email-campaigns": ["/marketing/email-campaigns"],
  "ai-studio": ["/ai"],
  visitors: ["/analytics/visitors"],
  profit: ["/profit"],
  "ad-spend": ["/ads"],
} as const satisfies Record<string, readonly string[]>;

export type FeatureAppId = keyof typeof FEATURE_APP_PAGES;

/**
 * What each store removed, kept for the session: the bootstrap hands it over
 * (lib/bootstrap) and every menu reads it. This device keeps a copy, so a menu
 * drawn before the answer is in does not show a removed page for a moment.
 */
const kept = new Map<string, InstalledApps>();
const asked = new Set<string>();
const listeners = new Set<() => void>();
const NONE: InstalledApps = { removed: [] };
let session = 0;

const hintKey = (workspaceId: string) => `zimos.removedApps.${workspaceId}`;

function readHint(workspaceId: string): InstalledApps {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(hintKey(workspaceId)) ?? "null");
    return Array.isArray(value) ? { removed: value.filter((id): id is string => typeof id === "string") } : NONE;
  } catch {
    return NONE;
  }
}

function snapshot(workspaceId: string): InstalledApps {
  if (!kept.has(workspaceId)) kept.set(workspaceId, readHint(workspaceId));
  return kept.get(workspaceId)!;
}

/** Keeps the server's answer for this store: from the bootstrap, a read, or after a change. */
export function seedInstalledApps(workspaceId: string, answer: InstalledApps): void {
  asked.add(workspaceId);
  kept.set(workspaceId, answer);
  try {
    if (answer.removed.length > 0) localStorage.setItem(hintKey(workspaceId), JSON.stringify(answer.removed));
    else localStorage.removeItem(hintKey(workspaceId));
  } catch {
    // Private mode or a full disk: the menu waits for the answer on the next visit.
  }
  listeners.forEach((listener) => listener());
}

/** The session ended. Also the test seam. */
export function forgetInstalledApps(): void {
  session += 1;
  kept.clear();
  asked.clear();
  listeners.forEach((listener) => listener());
}
onSessionEnd(forgetInstalledApps);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

async function load(workspaceId: string): Promise<void> {
  asked.add(workspaceId);
  const from = session;
  const answer = await appsInstalled(apiClient, workspaceId).catch(() => null);
  if (from !== session) return;
  if (answer) seedInstalledApps(workspaceId, answer);
  // Asked again on the next visit. Until then everything is installed, as it is without the library.
  else asked.delete(workspaceId);
}

/** What the current store has installed. While the library is off (VITE_APPS_ENABLED) that is everything, and nothing is asked. */
export function useInstalledApps() {
  const { currentWorkspace } = useWorkspace();
  const workspaceId = APPS_ENABLED ? currentWorkspace?.id : undefined;
  const answer = useSyncExternalStore(subscribe, () => (workspaceId ? snapshot(workspaceId) : NONE));

  useEffect(() => {
    if (workspaceId && !asked.has(workspaceId)) void load(workspaceId);
  }, [workspaceId]);

  return useMemo(() => {
    const removed = new Set(answer.removed);
    const pages = new Set(Object.entries(FEATURE_APP_PAGES).flatMap(([id, paths]) => (removed.has(id) ? [...paths] : [])) as string[]);
    return {
      /** Whether the store has this feature. */
      installed: (id: FeatureAppId) => !removed.has(id),
      /** Whether the page belongs to a feature the store removed. */
      hides: (path: string) => pages.has(path),
    };
  }, [answer]);
}
