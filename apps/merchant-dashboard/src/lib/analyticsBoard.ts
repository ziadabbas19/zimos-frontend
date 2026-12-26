import {
  reportsBoardGetLayout,
  reportsBoardResetLayout,
  reportsBoardSetLayout,
  reportsBoardSetLook,
  type HomeShortcuts,
  type ReportsBoardCardSize,
  type ReportsBoardLayout,
  type ReportsBoardMoney,
} from "@store-builder/api-client";
import { useMemo } from "react";
import { apiClient } from "@/lib/apiClient";
import { createRowStore } from "@/lib/shortcutRows";

/**
 * This member's Analytics board (which cards, in what order, how wide, under
 * which headings), kept for the session like the Home shortcuts row
 * (lib/shortcutRows) and arranged in the same editor. No bootstrap hands it
 * over: the Analytics pages ask once.
 */
export interface BoardAnswer extends HomeShortcuts {
  sizes: Record<string, ReportsBoardCardSize>;
  sections: Record<string, string>;
  /** The currency they read in; null: the store's own. */
  money: ReportsBoardMoney | null;
  insights: boolean;
}

const asRow = (layout: ReportsBoardLayout): BoardAnswer => ({
  customized: layout.customized,
  shortcuts: layout.cards,
  defaults: layout.defaults,
  available: layout.available,
  // An API from before the headings names no limit, and no look.
  max: layout.max ?? layout.available.length,
  sizes: layout.sizes ?? {},
  sections: layout.sections ?? {},
  money: layout.money ?? null,
  insights: layout.insights ?? true,
});

const store = createRowStore<BoardAnswer>((workspaceId) => reportsBoardGetLayout(apiClient, workspaceId).then(asRow), "analyticsBoard");

export const seedAnalyticsBoard = store.seed;
export const readAnalyticsBoard = store.read;
export const forgetAnalyticsBoard = store.forget;
export const useAnalyticsBoard = store.useRow;

/** The currency this member reads the amounts in, null for the store's own: the same object until it changes, however often the board is read again. */
export function useBoardMoney(workspaceId: string, userId: string | undefined): ReportsBoardMoney | null {
  const money = store.useRow(workspaceId, userId).answer?.money;
  const [currency, rate] = [money?.currency, money?.rate];
  return useMemo(() => (currency && rate ? { currency, rate } : null), [currency, rate]);
}

/** Widths and headings left out stay as they are stored. */
export const saveAnalyticsBoard = (workspaceId: string, cards: string[], look: Partial<Pick<BoardAnswer, "sizes" | "sections">> = {}) =>
  reportsBoardSetLayout(apiClient, workspaceId, { cards, ...look }).then(asRow);
export const resetAnalyticsBoard = (workspaceId: string) => reportsBoardResetLayout(apiClient, workspaceId).then(asRow);

/** The currency the amounts are read in, or whether the insights are up. The cards stay as they are. */
export async function saveBoardLook(workspaceId: string, look: { money?: ReportsBoardMoney | null; insights?: boolean }): Promise<void> {
  store.seed(workspaceId, asRow(await reportsBoardSetLook(apiClient, workspaceId, look)));
}
