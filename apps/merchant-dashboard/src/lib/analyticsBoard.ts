import {
  reportsBoardGetLayout,
  reportsBoardResetLayout,
  reportsBoardSetLayout,
  type HomeShortcuts,
  type ReportsBoardLayout,
} from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { createRowStore } from "@/lib/shortcutRows";

/**
 * This member's Analytics board (which cards, in what order), kept for the
 * session like the Home shortcuts row (lib/shortcutRows) and arranged in the
 * same editor. No bootstrap hands it over: the Analytics page asks once.
 */
const asRow = (layout: ReportsBoardLayout): HomeShortcuts => ({
  customized: layout.customized,
  shortcuts: layout.cards,
  defaults: layout.defaults,
  available: layout.available,
  // A board may hold every card there is.
  max: layout.available.length,
});

const store = createRowStore((workspaceId) => reportsBoardGetLayout(apiClient, workspaceId).then(asRow), "analyticsBoard");

export const seedAnalyticsBoard = store.seed;
export const readAnalyticsBoard = store.read;
export const forgetAnalyticsBoard = store.forget;
export const useAnalyticsBoard = store.useRow;
export const saveAnalyticsBoard = (workspaceId: string, cards: string[]) => reportsBoardSetLayout(apiClient, workspaceId, cards).then(asRow);
export const resetAnalyticsBoard = (workspaceId: string) => reportsBoardResetLayout(apiClient, workspaceId).then(asRow);
