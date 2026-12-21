import { useSyncExternalStore } from "react";
import { reportsBoardGetPins, reportsBoardSetPins } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { onSessionEnd } from "@/lib/requestCache";

/**
 * The reports this member pinned to the top of the reports list, by store, kept
 * for the session. Null until the server has answered: a pin drawn before that
 * could be taken for one that is not there.
 */
const kept = new Map<string, string[]>();
const listeners = new Set<() => void>();
const asked = new Map<string, Promise<void>>();

function keep(workspaceId: string, pins: string[]) {
  kept.set(workspaceId, pins);
  listeners.forEach((listener) => listener());
}

/** Asks once however many buttons are on the page. A failed read keeps what was known; the next visit asks again. */
export function readReportPins(workspaceId: string): Promise<void> {
  const running = asked.get(workspaceId);
  if (running) return running;
  const read = reportsBoardGetPins(apiClient, workspaceId)
    .then((pins) => {
      if (asked.get(workspaceId) === read) keep(workspaceId, pins);
    })
    .catch(() => undefined)
    .finally(() => {
      if (asked.get(workspaceId) === read) asked.delete(workspaceId);
    });
  asked.set(workspaceId, read);
  return read;
}

/** Shown at once; put back if the server refuses. */
export async function savePins(workspaceId: string, pins: string[]): Promise<void> {
  const before = kept.get(workspaceId) ?? [];
  keep(workspaceId, pins);
  try {
    await reportsBoardSetPins(apiClient, workspaceId, pins);
  } catch (error) {
    // Only if nothing was pinned since.
    if (kept.get(workspaceId) === pins) keep(workspaceId, before);
    throw error;
  }
}

/** The session ended. Also the test seam. */
export function forgetReportPins() {
  kept.clear();
  asked.clear();
  listeners.forEach((listener) => listener());
}
onSessionEnd(forgetReportPins);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useReportPins = (workspaceId: string): string[] | null => useSyncExternalStore(subscribe, () => kept.get(workspaceId) ?? null);
