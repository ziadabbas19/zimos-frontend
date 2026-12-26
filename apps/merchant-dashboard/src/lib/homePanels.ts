import { dashboardGetHomePanels } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { createRowStore } from "@/lib/shortcutRows";

/**
 * The tables this member put on the Home page (backend dashboard/homePanels.js,
 * memberships.home_panels), kept for the session like the Home row
 * (lib/shortcutRows): the dashboard bootstrap hands them over, so Home never
 * asks for them.
 */
const store = createRowStore((workspaceId) => dashboardGetHomePanels(apiClient, workspaceId), "homePanels");

export const seedHomePanels = store.seed;
export const forgetHomePanels = store.forget;
export const useHomePanels = store.useRow;
