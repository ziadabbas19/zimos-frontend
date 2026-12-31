import { useEffect, useRef, useSyncExternalStore } from "react";
import { apiErrorCode, inboxListConversations, reviewsSummary } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { hasAnyPermission, hasPermission } from "@/lib/permissions";

/**
 * The counts of work waiting, shared by the side menu, the phone dock and
 * home: calls due now, confirmed orders with no courier booked, unread
 * messages, reviews waiting for the merchant's approval. One poll per store for the whole shell, every minute while the
 * tab is visible. A count the role may not read is not asked for, and is
 * `null` (as is one the server refuses): the row shows no badge rather than a zero.
 */
export interface WorkCounts {
  toConfirm: number | null;
  toShip: number | null;
  unread: number | null;
  reviews: number | null;
}

const EMPTY: WorkCounts = { toConfirm: null, toShip: null, unread: null, reviews: null };
/** The one-row inbox read behind the unread badge; the dashboard bootstrap answers this exact read (lib/bootstrap). */
export const INBOX_UNREAD_PARAMS = { status: "open", unread: true, limit: 1 } as const;
const REFRESH_MS = 60_000;

let state: { workspaceId: string | null; counts: WorkCounts } = { workspaceId: null, counts: EMPTY };
/** What this member may do in the store being read; undefined (an older API) asks for every count. */
let permissions: readonly string[] | undefined;
const listeners = new Set<() => void>();
let timer: number | undefined;

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const snapshot = () => state.counts;

// Stores whose plan lacks reviews (403 PLAN_FEATURE_REQUIRED): not asked again until the dashboard reloads.
const reviewsLocked = new Set<string>();

/** The counts that are read together: an order that moved changes the first two, a thread or a review its own. */
export type WorkCountsPart = "orders" | "unread" | "reviews";
const PARTS: readonly WorkCountsPart[] = ["orders", "unread", "reviews"];

const READERS: Record<WorkCountsPart, (workspaceId: string) => Promise<Partial<WorkCounts>>> = {
  async orders(workspaceId) {
    const [confirm, pipeline] = await Promise.allSettled([
      hasAnyPermission(permissions, ["orders.confirm", "orders.manage"]) ? apiClient.getConfirmationQueueCounts(workspaceId) : null,
      hasPermission(permissions, "orders.view") ? apiClient.getOrderPipeline(workspaceId) : null,
    ]);
    return {
      toConfirm: confirm.status === "fulfilled" ? (confirm.value?.pendingDue ?? null) : null,
      toShip: pipeline.status === "fulfilled" ? (pipeline.value?.stages?.ready_to_ship ?? null) : null,
    };
  },
  async unread(workspaceId) {
    if (!hasPermission(permissions, "orders.confirm")) return { unread: null };
    try {
      return { unread: (await inboxListConversations(apiClient, workspaceId, INBOX_UNREAD_PARAMS))?.counts?.unread ?? null };
    } catch {
      return { unread: null };
    }
  },
  async reviews(workspaceId) {
    if (!hasPermission(permissions, "products.manage")) return { reviews: null };
    if (reviewsLocked.has(workspaceId)) return {};
    try {
      return { reviews: (await reviewsSummary(apiClient, workspaceId))?.pending ?? null };
    } catch (err) {
      if (apiErrorCode(err) === "PLAN_FEATURE_REQUIRED") reviewsLocked.add(workspaceId);
      return { reviews: null };
    }
  },
};

const KEYS = Object.keys(EMPTY) as Array<keyof WorkCounts>;

function show(workspaceId: string, read: Partial<WorkCounts>) {
  if (state.workspaceId !== workspaceId) return;
  const next = { ...state.counts, ...read };
  if (KEYS.every((key) => next[key] === state.counts[key])) return;
  state = { workspaceId, counts: next };
  emit();
}

/** Each part being read, and whether something changed since it was asked. */
const reading = new Map<string, { again: boolean }>();

/**
 * Reads one part and shows it when it comes, so a slow answer never holds back
 * the others. Asked while it is already being read: one request, unless
 * `changed` — that answer may have left before the change, so it is read once more.
 */
async function load(workspaceId: string, part: WorkCountsPart, changed = false) {
  const key = `${workspaceId}:${part}`;
  const running = reading.get(key);
  if (running) {
    running.again ||= changed;
    return;
  }
  const entry = { again: false };
  reading.set(key, entry);
  try {
    show(workspaceId, await READERS[part](workspaceId));
  } finally {
    reading.delete(key);
    if (entry.again && state.workspaceId === workspaceId) void load(workspaceId, part);
  }
}

const loadAll = (workspaceId: string) => PARTS.forEach((part) => void load(workspaceId, part));

function start(workspaceId: string, held: readonly string[] | undefined) {
  permissions = held;
  if (state.workspaceId !== workspaceId) {
    state = { workspaceId, counts: EMPTY };
    emit();
  }
  loadAll(workspaceId);
  window.clearInterval(timer);
  timer = window.setInterval(() => {
    if (document.visibilityState === "visible" && state.workspaceId) loadAll(state.workspaceId);
  }, REFRESH_MS);
}

/** Ask for fresh counts now — after confirming an order, booking a courier, reading a thread: `parts`, or all of them. */
export function refreshWorkCounts(...parts: WorkCountsPart[]) {
  const { workspaceId } = state;
  if (workspaceId) (parts.length > 0 ? parts : PARTS).forEach((part) => void load(workspaceId, part, true));
}

/**
 * The counts for `workspaceId` as the shell's poll last read them, without
 * asking for anything: for a part of a page that shows one beside the menu's.
 */
export function useKnownWorkCounts(workspaceId: string | null | undefined): WorkCounts {
  const counts = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  return workspaceId && state.workspaceId === workspaceId ? counts : EMPTY;
}

/**
 * The counts for `workspaceId` that a member with `held` permissions may
 * read. The first caller starts the poll; every caller shares the same
 * numbers, so the dock and the side menu never disagree.
 */
export function useWorkCounts(workspaceId: string | null | undefined, held?: readonly string[]): WorkCounts {
  const counts = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  const latest = useRef(held);
  latest.current = held;
  // The store read again brings the same permissions in a new list: that is not a reason to ask again.
  const heldKey = held?.join();
  useEffect(() => {
    if (!workspaceId) return;
    start(workspaceId, latest.current);
    const onVisible = () => {
      if (document.visibilityState === "visible") loadAll(workspaceId);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [workspaceId, heldKey]);
  return workspaceId && state.workspaceId === workspaceId ? counts : EMPTY;
}
