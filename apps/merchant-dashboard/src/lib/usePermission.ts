import type { Permission } from "@store-builder/api-client";
import { useWorkspace } from "@/context/WorkspaceContext";
import { hasPermission } from "./permissions";

/** Whether this member holds `permission` in the store that is open: what a button asks before it is offered (lib/permissions). */
export function usePermission(permission: Permission): boolean {
  return hasPermission(useWorkspace().currentWorkspace?.permissions, permission);
}
