import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Workspace } from "@store-builder/api-client";
import { AccountMenu } from "@/components/shell/AccountMenu";
import { CURRENT_WORKSPACE_KEY } from "@/lib/currentWorkspace";
import { accountOf, noteAccount, noteStore, savedAccounts } from "@/lib/savedAccounts";
import { signOutWaiting, switchAccount } from "@/lib/switchAccount";
import { LoginPage } from "@/pages/LoginPage";
import { authMock, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MULTI_ACCOUNT_ENABLED: true }));
// The real client: the tokens' way through it is what is under test. Only fetch is answered here.
vi.mock("@/lib/apiClient", async (original) => await original());
const { apiClient } = await import("@/lib/apiClient");

const token = (sub: string, n: number) => `h.${btoa(JSON.stringify({ sub, n }))}.s`;
const pair = (sub: string, n = 1) => ({ accessToken: token(sub, n), refreshToken: `${sub}-refresh-${n}` });

const assign = vi.fn();
const sent = vi.fn();
let answer: (path: string, body: { refreshToken?: string }) => { status: number; body: unknown };

beforeEach(() => {
  answer = () => ({ status: 200, body: {} });
  assign.mockReset();
  sent.mockReset();
  vi.stubGlobal("location", { ...window.location, pathname: "/", assign });
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
    const path = url.replace(/^.*\/api\/v1/, "");
    const body = init.body ? (JSON.parse(String(init.body)) as { refreshToken?: string }) : {};
    sent(path, body);
    const reply = answer(path, body);
    return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { "content-type": "application/json" } });
  });
});
afterEach(() => vi.unstubAllGlobals());

/** Mona signed in, on her second store. */
function monaOpen() {
  apiClient.setTokens(pair("mona"));
  noteAccount({ id: "mona", name: "Mona Adel", email: "mona@zimos.test" });
  localStorage.setItem(CURRENT_WORKSPACE_KEY, "ws_mona_2");
}
/** Then Omar signs in on the same device. */
function omarToo() {
  apiClient.setTokens(pair("omar"));
  noteAccount({ id: "omar", name: "Omar Said", email: "omar@zimos.test" });
  localStorage.setItem(CURRENT_WORKSPACE_KEY, "ws_omar");
}
const waitingIds = () => savedAccounts().filter((account) => account.tokens).map((account) => account.id);

describe("several accounts on one device", () => {
  it("signing in to another keeps the first, with its tokens and its store", () => {
    monaOpen();
    apiClient.setTokens(pair("omar"));
    expect(accountOf(apiClient.tokens.accessToken)).toBe("omar");
    expect(savedAccounts()).toEqual([{ id: "mona", name: "Mona Adel", email: "mona@zimos.test", workspaceId: "ws_mona_2", tokens: pair("mona") }]);
    // Omar does not land in Mona's store.
    expect(localStorage.getItem(CURRENT_WORKSPACE_KEY)).toBeNull();
  });

  it("switching trades places: each account's tokens are in one place only, and its store comes back", async () => {
    monaOpen();
    omarToo();
    await switchAccount("mona");
    expect(apiClient.tokens).toEqual(pair("mona"));
    expect(localStorage.getItem(CURRENT_WORKSPACE_KEY)).toBe("ws_mona_2");
    expect(waitingIds()).toEqual(["omar"]);
    expect(localStorage.getItem("sb.accounts")).not.toContain("mona-refresh");
    expect(assign).toHaveBeenCalledWith("/");
  });

  it("a refresh of the open account moves nobody", () => {
    monaOpen();
    omarToo();
    apiClient.setTokens(pair("omar", 2));
    expect(waitingIds()).toEqual(["mona"]);
    expect(apiClient.tokens.refreshToken).toBe("omar-refresh-2");
  });

  it("signing out ends the open account and leaves the others signed in", async () => {
    monaOpen();
    omarToo();
    await apiClient.logout();
    expect(sent).toHaveBeenCalledWith("/auth/logout", { refreshToken: "omar-refresh-1" });
    expect(apiClient.isAuthenticated()).toBe(false);
    expect(savedAccounts().map((account) => account.id)).toEqual(["mona"]);
  });

  it("an account whose password was changed is refused when opened, and only it is forgotten", async () => {
    monaOpen();
    omarToo();
    await switchAccount("mona");
    answer = () => ({ status: 401, body: { error: { code: "SESSION_ENDED", message: "ended" } } });
    await expect(apiClient.meDetails()).rejects.toMatchObject({ status: 401 });
    expect(apiClient.isAuthenticated()).toBe(false);
    expect(waitingIds()).toEqual(["omar"]);
    expect(savedAccounts()).toHaveLength(1);
  });

  it("a waiting account can be signed out from the list, on the server too", async () => {
    monaOpen();
    omarToo();
    await signOutWaiting("mona");
    expect(waitingIds()).toEqual([]);
    expect(sent).toHaveBeenCalledWith("/auth/logout", { refreshToken: "mona-refresh-1" });
    expect(accountOf(apiClient.tokens.accessToken)).toBe("omar");
  });

  it("the account menu lists the others and opens one, with nobody signed out", async () => {
    monaOpen();
    omarToo();
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_omar", name: "Omar Store", role: "owner" });
    const { user } = renderWithProviders(<AccountMenu />);
    await user.click(screen.getByRole("button", { name: "Account menu" }));
    expect(await screen.findByRole("menuitem", { name: "Add another account" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitem", { name: /Mona Adel.*mona@zimos\.test/ }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/"));
    expect(accountOf(apiClient.tokens.accessToken)).toBe("mona");
    expect(authMock.logout).not.toHaveBeenCalled();
  });

  it("the sign-in page offers the accounts waiting here", async () => {
    monaOpen();
    omarToo();
    await apiClient.logout();
    authMock.user = null;
    authMock.status = "guest";
    const { user } = renderWithProviders(<LoginPage />, { route: "/login" });
    await user.click(screen.getByRole("button", { name: /Mona Adel/ }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/"));
    expect(accountOf(apiClient.tokens.accessToken)).toBe("mona");
  });

  it("the sign-in page lists an account by its store's name and logo, not by its person", () => {
    monaOpen();
    noteStore("mona", { name: "Mona Home", logo: "https://cdn.example.com/mona.png" });
    omarToo();
    noteStore("omar", { name: "Omar Store", logo: null });
    authMock.user = fake<NonNullable<typeof authMock.user>>({ id: "omar", fullName: "Omar Said", email: "omar@zimos.test" });
    renderWithProviders(<LoginPage />, { route: "/login" });
    const mona = screen.getByRole("button", { name: /^Mona Home\s*mona@zimos\.test$/ });
    expect(mona.querySelector("img")).toHaveAttribute("src", "https://cdn.example.com/mona.png");
    // The open account is listed the same way; a store with no logo has its letter.
    expect(screen.getByRole("button", { name: /Omar Store\s*omar@zimos\.test$/ }).querySelector("img")).toBeNull();
    expect(screen.queryByText("Mona Adel")).not.toBeInTheDocument();
    expect(screen.queryByText("Omar Said")).not.toBeInTheDocument();
  });

  it("keeps an account's store while another is open, and forgets it when the account is signed out", async () => {
    monaOpen();
    noteStore("mona", { name: "Mona Home", logo: null });
    noteStore("nobody", { name: "Not kept", logo: null });
    omarToo();
    expect(savedAccounts().map((account) => account.store?.name)).toEqual(["Mona Home", undefined]);
    await signOutWaiting("mona");
    expect(localStorage.getItem("sb.accounts")).not.toContain("Mona Home");
  });
});
