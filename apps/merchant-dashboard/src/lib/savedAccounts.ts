import { useSyncExternalStore } from "react";
import type { TokenPair } from "@store-builder/api-client";
import { CURRENT_WORKSPACE_KEY, storedWorkspaceId } from "@/lib/currentWorkspace";

/**
 * The accounts signed in on this device (MULTI_ACCOUNT_ENABLED). One of them is
 * open: its tokens are where they always were (the client's token storage). The
 * others wait here with their own tokens and the store each was last on, and
 * opening one puts its tokens in that place (lib/switchAccount).
 *
 * A refresh token works once and a second use ends every session of its account,
 * so an account's tokens are only ever in one of the two places: `adoptTokens`
 * moves them, as the client is given another account's (lib/apiClient).
 */
export const ACCOUNTS_KEY = "sb.accounts";

export interface SavedAccount {
  id: string;
  name: string;
  email: string;
  /** The store last open in it, to come back to. */
  workspaceId: string | null;
  /** That store's name and picture, which the account is listed by. Missing until a store has been open in it here. */
  store?: { name: string; logo: string | null };
  /** Null while the account is the open one. */
  tokens: { accessToken: string; refreshToken: string } | null;
}

/** The account an access token is for (its `sub`), or null for anything that is not one of ours. */
export function accountOf(accessToken: string | null | undefined): string | null {
  const body = accessToken?.split(".")[1];
  if (!body) return null;
  try {
    const { sub } = JSON.parse(atob(body.replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: unknown };
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

function readRaw(): string {
  try {
    return localStorage.getItem(ACCOUNTS_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

const NONE: SavedAccount[] = [];
let cached: { raw: string; accounts: SavedAccount[] } = { raw: "[]", accounts: NONE };

export function savedAccounts(): SavedAccount[] {
  const raw = readRaw();
  if (raw === cached.raw) return cached.accounts;
  let accounts = NONE;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) accounts = parsed.filter((entry): entry is SavedAccount => typeof entry?.id === "string");
  } catch {
    // Not ours: as if nothing was kept.
  }
  cached = { raw, accounts };
  return accounts;
}

const listeners = new Set<() => void>();

function write(accounts: SavedAccount[]): void {
  try {
    if (accounts.length) localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    else localStorage.removeItem(ACCOUNTS_KEY);
  } catch {
    /* private mode: one account at a time, as without the feature */
  }
  listeners.forEach((listener) => listener());
}

/** Who the open account is, kept so it can be named once another one is open. */
export function noteAccount({ id, name, email }: Pick<SavedAccount, "id" | "name" | "email">): void {
  const accounts = savedAccounts();
  const known = accounts.find((account) => account.id === id);
  if (known && known.name === name && known.email === email) return;
  if (known) write(accounts.map((account) => (account.id === id ? { ...account, name, email } : account)));
  else write([...accounts, { id, name, email, workspaceId: null, tokens: null }]);
}

/** The store open in an account, kept so the account can be listed by it while no store can be read. */
export function noteStore(id: string, store: NonNullable<SavedAccount["store"]>): void {
  const accounts = savedAccounts();
  const known = accounts.find((account) => account.id === id);
  if (!known || (known.store?.name === store.name && known.store.logo === store.logo)) return;
  write(accounts.map((account) => (account.id === id ? { ...account, store } : account)));
}

/** The account is signed out here: nothing of it is kept. */
export function dropAccount(id: string | null): void {
  const accounts = savedAccounts();
  if (id && accounts.some((account) => account.id === id)) write(accounts.filter((account) => account.id !== id));
}

/** Flag off: tokens an earlier build kept are not left behind. */
export function dropAllAccounts(): void {
  if (savedAccounts().length) write([]);
}

/**
 * The client is about to hold `next` in place of `current`. When they are two
 * accounts, the one leaving is put by with its tokens and its store, and the
 * one coming takes its own store back. True when the account changed.
 */
export function adoptTokens(current: TokenPair, next: TokenPair): boolean {
  const to = accountOf(next.accessToken);
  if (!to) return false;
  const from = accountOf(current.accessToken);
  const { accessToken, refreshToken } = current;
  const accounts = savedAccounts();
  const coming = accounts.find((account) => account.id === to);
  if (from === to || !(from || coming?.tokens)) return false;

  write(
    accounts.map((account) => {
      if (account.id === to) return { ...account, tokens: null };
      if (account.id === from && accessToken && refreshToken) return { ...account, workspaceId: storedWorkspaceId(), tokens: { accessToken, refreshToken } };
      return account;
    })
  );
  try {
    if (coming?.workspaceId) localStorage.setItem(CURRENT_WORKSPACE_KEY, coming.workspaceId);
    else localStorage.removeItem(CURRENT_WORKSPACE_KEY);
  } catch {
    /* private mode */
  }
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Every account signed in on this device, the open one among them. */
export function useSavedAccounts(): SavedAccount[] {
  return useSyncExternalStore(subscribe, savedAccounts);
}

/** The accounts waiting on this device: signed in, and not the open one. */
export function useWaitingAccounts(): SavedAccount[] {
  return useSavedAccounts().filter((account) => account.tokens);
}
