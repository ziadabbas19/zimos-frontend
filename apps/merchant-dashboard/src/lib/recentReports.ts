/**
 * The reports opened last from the reports list on this device, newest first,
 * by store. Kept on the device rather than the server: it is a trail back to
 * what was just read here, and a teammate's list does not move for it.
 */
const KEY = "sb.recentReports";
/** As many as a glance takes in; older ones fall off. */
export const RECENT_MOST = 5;

function readAll(): Record<string, string[]> {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
  } catch {
    return {};
  }
}

export function recentReports(workspaceId: string | null | undefined): string[] {
  if (!workspaceId) return [];
  const ids = readAll()[workspaceId];
  return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string").slice(0, RECENT_MOST) : [];
}

/** Opened again, it moves to the front instead of appearing twice. A full or refused storage keeps the trail as it was. */
export function noteReportOpened(workspaceId: string | null | undefined, id: string): void {
  if (!workspaceId) return;
  const all = readAll();
  all[workspaceId] = [id, ...recentReports(workspaceId).filter((seen) => seen !== id)].slice(0, RECENT_MOST);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // Private browsing or a full disk: nothing to remember with.
  }
}
