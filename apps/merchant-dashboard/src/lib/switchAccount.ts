import { apiClient } from "@/lib/apiClient";
import { dropAccount, savedAccounts } from "@/lib/savedAccounts";

/** The whole page again at `path`: nothing the last account read stays in memory. */
export function openAfresh(path: string): void {
  window.location.assign(path);
}

/**
 * Opens an account waiting on this device. In turn with the tabs' token
 * refresh, so the tokens put by are the last ones the server gave. One whose
 * password was changed since is refused on its first read, and the sign-in page
 * follows, as for any ended session.
 */
export async function switchAccount(id: string, path = "/"): Promise<void> {
  const opened = await apiClient.inRefreshTurn(() => {
    const tokens = savedAccounts().find((account) => account.id === id)?.tokens;
    if (tokens) apiClient.setTokens(tokens);
    return Boolean(tokens);
  });
  if (opened) openAfresh(path);
}

/** Signs a waiting account out: on this device at once, and on the server when it can be reached. */
export async function signOutWaiting(id: string): Promise<void> {
  const refreshToken = savedAccounts().find((account) => account.id === id)?.tokens?.refreshToken;
  dropAccount(id);
  if (!refreshToken) return;
  await apiClient.request("/auth/logout", { method: "POST", body: { refreshToken }, auth: false }).catch(() => undefined);
}
