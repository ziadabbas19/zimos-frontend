import { rememberPlace } from "./recent";

/**
 * The places opened, on their way to the recent ones (lib/search/recent). An
 * address is named by the index of the dashboard (lib/search/siteIndex), which
 * is fetched after the page: the addresses opened before it is here wait, in
 * memory only, and are named in their order when it comes.
 */

type NameOf = (pathname: string, search: string) => string | undefined;

/** Addresses kept waiting: more than the recent places ever show. */
const WAITING = 20;

let nameOf: NameOf | null = null;
let waiting: Array<{ workspaceId: string; pathname: string; search: string }> = [];

export function visited(workspaceId: string, pathname: string, search: string): void {
  if (!nameOf) {
    waiting = [...waiting, { workspaceId, pathname, search }].slice(-WAITING);
    return;
  }
  const id = nameOf(pathname, search);
  if (id) rememberPlace(workspaceId, id);
}

/** The index is here: names what waited, and every address from now on. */
export function nameVisits(resolve: NameOf): void {
  nameOf = resolve;
  const waited = waiting;
  waiting = [];
  for (const visit of waited) visited(visit.workspaceId, visit.pathname, visit.search);
}
