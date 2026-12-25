import { appsConnections, type AppConnectionState } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { apiClient } from "@/lib/apiClient";
import { useInstalledApps } from "@/lib/installedApps";
import { hasAnyPermission } from "@/lib/permissions";
import { useCachedAsync } from "@/lib/useCachedAsync";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { appsOf, type StoreApp } from "./appCatalog";

/** Where an app stands in this store. `ready`: always on, there is nothing to connect. */
export type AppState = AppConnectionState | "installed" | "none" | "ready";

/**
 * The library as this member sees it: the apps their role can open, each with
 * where it stands. The connections are one read, kept for the session so the
 * way back from an app shows the library at once, and read again on the way.
 */
export function useAppLibrary() {
  const workspaceId = useWorkspaceId();
  const { currentWorkspace } = useWorkspace();
  const installed = useInstalledApps();
  const plan = usePlanFeatures();
  const connections = useCachedAsync(`apps:${workspaceId}`, () => appsConnections(apiClient, workspaceId), [workspaceId]);
  const states = connections.data?.connections;

  const apps = appsOf(connections.data ?? undefined).filter((app) => hasAnyPermission(currentWorkspace?.permissions, app.requires) && !(app.plan && plan.gated(app.plan)));

  function stateOf(app: StoreApp): AppState {
    if (app.kind === "feature") return installed.installed(app.id) ? "installed" : "none";
    if (!app.connection) return "ready";
    return states?.[app.connection] ?? "none";
  }

  return { apps, stateOf, connections };
}
