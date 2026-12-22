import type { PosLocation } from "@store-builder/api-client";

/*
 * The till's arithmetic and what the device remembers, apart from the screen so
 * the tests can read them on their own. Money is in minor units throughout.
 */

const storageKey = (workspaceId: string) => `zimos.pos.location.${workspaceId}`;

/** The location this device last sold from in this store, if it is still open. */
export function rememberedLocation(workspaceId: string, locations: readonly PosLocation[]): PosLocation | null {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(storageKey(workspaceId));
  } catch {
    saved = null;
  }
  const found = saved ? locations.find((l) => l.id === saved) : undefined;
  if (found) return found;
  // One place to sell from: nothing to choose.
  return locations.length === 1 ? locations[0] : null;
}

export function rememberLocation(workspaceId: string, locationId: string | null): void {
  try {
    if (locationId) localStorage.setItem(storageKey(workspaceId), locationId);
    else localStorage.removeItem(storageKey(workspaceId));
  } catch {
    // A browser that keeps nothing asks again next time.
  }
}

/** Cash received less the total: negative while the customer still owes. */
export const changeDue = (cashReceived: number, total: number): number => cashReceived - total;

/**
 * The amounts a customer usually hands over for `total`: the exact sum, then the
 * next round 50, 100, 200 and 500 above it (in major units), each once.
 */
export function quickAmounts(total: number, minorPerMajor = 100): number[] {
  if (total <= 0) return [];
  const out = [total];
  for (const step of [50, 100, 200, 500]) {
    const unit = step * minorPerMajor;
    const rounded = Math.ceil(total / unit) * unit;
    if (!out.includes(rounded)) out.push(rounded);
  }
  return out.sort((a, b) => a - b).slice(0, 4);
}

/** Enough digits for the server to take it as a phone (core/utils/phone.js MIN_PHONE_DIGITS). */
export const isWholePhone = (phone: string | undefined): boolean => (phone ?? "").replace(/\D/g, "").length >= 8;
