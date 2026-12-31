import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { ApiError, type AuthUser, type Workspace } from "@store-builder/api-client";
import { fakeBackend } from "@/test/fakeBackend";
import { authMock, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";
import { ConnectAssistantPage } from "./ConnectAssistantPage";

const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const ask = new URLSearchParams({ response_type: "code", client_id: "c.1", redirect_uri: CALLBACK, code_challenge: "x".repeat(43), code_challenge_method: "S256", state: "s1" });
const CLIENT = "GET /workspaces/ws_1/mcp/client";
const claude = { client: { name: "Claude", returnsTo: "claude.ai", local: false } };

const render = (query = ask.toString()) => renderWithProviders(<ConnectAssistantPage />, { route: `/connect/assistant?${query}`, path: "/connect/assistant" });

const stores = [
  fake<Workspace>({ id: "ws_1", name: "Nile Store", role: "owner", permissions: SYSTEM_ROLE_PERMISSIONS.owner }),
  fake<Workspace>({ id: "ws_2", name: "Delta Store", role: "custom_role", permissions: ["api_keys.manage"] }),
  fake<Workspace>({ id: "ws_3", name: "Not mine", role: "order_operator", permissions: SYSTEM_ROLE_PERMISSIONS.order_operator }),
];
const assign = vi.fn();

beforeEach(() => {
  Object.assign(authMock, { status: "authenticated", user: fake<AuthUser>({ id: "u", email: "owner@zimos.test" }) });
  Object.assign(workspaceMock, { workspaces: stores, currentWorkspace: stores[0], loading: false });
  vi.stubGlobal("location", { href: "http://localhost/", origin: "http://localhost", assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
  assign.mockReset();
});

describe("connecting an assistant", () => {
  it("says who asks and where it returns, offers only stores they manage, and keeps publishing off", async () => {
    const calls = fakeBackend({ [CLIENT]: claude, "POST /workspaces/ws_2/mcp/allow": { redirectTo: `${CALLBACK}?code=1` } });
    const { user } = render();
    expect(await screen.findByRole("heading", { name: "Connect Claude to your store" })).toBeInTheDocument();
    expect(screen.getByText(/go back to claude\.ai/)).toBeInTheDocument();
    expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual(["Nile Store", "Delta Store"]);
    expect(screen.getByRole("checkbox", { name: /Publish the store/ })).not.toBeChecked();

    await user.selectOptions(screen.getByRole("combobox"), "ws_2");
    await user.click(screen.getByRole("checkbox", { name: /^Orders/ }));
    await user.click(screen.getByRole("button", { name: "Allow" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith(`${CALLBACK}?code=1`));
    const sent = calls.find((c) => c.method === "POST")?.body as { scopes: string[]; state: string };
    expect(sent.state).toBe("s1");
    expect(sent.scopes).toEqual(["products:read", "products:create", "products:update", "categories:read", "categories:create", "store:edit", "analytics:read"]);
    expect(screen.getByRole("heading", { name: "Connected" })).toBeInTheDocument();
  });

  it("shows the assistant's logo by the address it goes back to, never by the name it gives itself", async () => {
    fakeBackend({ [CLIENT]: claude });
    const real = render();
    await screen.findByRole("heading", { name: "Connect Claude to your store" });
    expect(real.container.querySelector('[data-slot="auth-tile"] svg')).not.toBeNull();
    real.unmount();

    fakeBackend({ [CLIENT]: { client: { name: "Claude", returnsTo: "claude.ai.example.com", local: false } } });
    const fakeOne = render();
    await screen.findByRole("heading", { name: "Connect Claude to your store" });
    expect(fakeOne.container.querySelector('[data-slot="auth-tile"]')).toBeNull();
  });

  it("publishing brings editing with it, and goes with it", async () => {
    fakeBackend({ [CLIENT]: claude });
    const { user } = render();
    const design = await screen.findByRole("checkbox", { name: /Store pages and look/ });
    const publish = screen.getByRole("checkbox", { name: /Publish the store/ });
    await user.click(design);
    await user.click(publish);
    expect(design).toBeChecked();
    await user.click(design);
    expect(publish).not.toBeChecked();
  });

  it("Cancel goes back and says so", async () => {
    fakeBackend({ [CLIENT]: claude });
    const { user } = render();
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect(assign).toHaveBeenCalledWith(`${CALLBACK}?error=access_denied&state=s1`);
  });

  it("never sends anyone to an address the server did not know", async () => {
    fakeBackend({ [CLIENT]: new ApiError("no", 422, "VALIDATION_ERROR") });
    render();
    expect(await screen.findByRole("heading", { name: "This connection link isn't valid" })).toBeInTheDocument();
    for (const name of ["Allow", "Cancel"]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
  });

  it("refuses a link without a code challenge, and someone who manages no store", async () => {
    const calls = fakeBackend({});
    const first = render("client_id=c.1&response_type=code");
    expect(await screen.findByRole("heading", { name: "This connection link isn't valid" })).toBeInTheDocument();
    first.unmount();
    Object.assign(workspaceMock, { workspaces: [stores[2]], currentWorkspace: stores[2] });
    render();
    expect(await screen.findByRole("heading", { name: "No store to connect" })).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });
});
