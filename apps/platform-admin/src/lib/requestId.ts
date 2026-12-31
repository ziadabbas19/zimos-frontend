/**
 * The id a money request carries, so that sending it again writes nothing twice.
 *
 * It belongs to the request, not to the window it was typed in: after a slow
 * or lost answer the window may be closed, or the page reloaded, and the same
 * credit typed again must still carry the id the server may already have seen.
 * `request` names what is being sent (the store, the kind, the amount); the id
 * is kept in this tab until `settleRequest` says the answer arrived, so the
 * next request, even an identical one, gets a new id.
 */
const PREFIX = "zimos.console.request:";
const memory = new Map<string, string>();

export function requestIdFor(request: string): string {
  let id = memory.get(request);
  try {
    id ??= sessionStorage.getItem(PREFIX + request) ?? undefined;
  } catch {
    /* no storage: memory alone */
  }
  id ??= crypto.randomUUID();
  memory.set(request, id);
  try {
    sessionStorage.setItem(PREFIX + request, id);
  } catch {
    /* no storage: memory alone */
  }
  return id;
}

export function settleRequest(request: string): void {
  memory.delete(request);
  try {
    sessionStorage.removeItem(PREFIX + request);
  } catch {
    /* no storage: memory alone */
  }
}
