import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { StoreLinkBar } from "@/components/StoreLinkBar";
import { api, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SYSTEM_ROLE_PERMISSIONS } from "@/test/systemRoles";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), CUSTOM_DOMAINS_ENABLED: true }));

/** The public answer: the domain shoppers are sent to, null while none is live. The domains page itself refuses this member. */
function ownDomain(primaryHost: string | null) {
  api.request.mockImplementation(((path: string) =>
    path === "/store/resolve-host?host=nile.zimos.co" ? Promise.resolve({ store: { primaryHost } }) : Promise.reject(new Error("403"))) as never);
}

beforeEach(() => {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner" });
  api.getWorkspaceAccess.mockResolvedValue(fake({ draft: false, restricted: false }));
});

describe("the way out to a store with a domain of its own", () => {
  it("asks which address to open: the domain first, then the ZIMOS one", async () => {
    ownDomain("www.nile.shop");
    const { user } = renderWithProviders(<StoreLinkBar slug="nile" />);
    await user.click(await screen.findByRole("button", { name: /View store/ }));
    const addresses = await screen.findAllByRole("menuitem");
    expect(addresses.map((item) => item.getAttribute("href"))).toEqual(["https://www.nile.shop", "https://nile.zimos.co"]);
    expect(addresses[0]).toHaveTextContent("Your own domain");
    expect(addresses[1]).toHaveTextContent("Your ZIMOS address");
    for (const item of addresses) expect(item).toHaveAttribute("target", "_blank");
  });

  it("asks without the session: a browser blocks the public store API's answer to a request that carries one", async () => {
    ownDomain("www.nile.shop");
    renderWithProviders(<StoreLinkBar slug="nile" />);
    await screen.findByRole("button", { name: /View store/ });
    expect(api.request).toHaveBeenCalledWith("/store/resolve-host?host=nile.zimos.co", { auth: false });
  });

  it("asks a member who may not manage the domains too: the address is public", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "order_operator", permissions: SYSTEM_ROLE_PERMISSIONS.order_operator });
    ownDomain("www.nile.shop");
    renderWithProviders(<StoreLinkBar slug="nile" />);
    expect(await screen.findByRole("button", { name: /View store/ })).toBeInTheDocument();
  });

  it.each([
    ["no domain of its own is live", () => ownDomain(null)],
    ["the answer does not come", () => api.request.mockRejectedValue(new Error("down"))],
  ])("opens the ZIMOS address at once while %s", async (_, answer) => {
    answer();
    renderWithProviders(<StoreLinkBar slug="nile" />);
    await waitFor(() => expect(api.request).toHaveBeenCalled());
    expect(await screen.findByRole("link", { name: /View store.*Live/ })).toHaveAttribute("href", "https://nile.zimos.co");
    expect(screen.queryByRole("button", { name: /View store/ })).toBeNull();
  });

  it("opens a draft store's preview on the address chosen", async () => {
    ownDomain("www.nile.shop");
    api.getWorkspaceAccess.mockResolvedValue(fake({ draft: true, restricted: false }));
    api.createStorePreviewToken.mockResolvedValue(fake({ token: "tok" }));
    const tab = { opener: {}, location: { href: "" } };
    const open = vi.spyOn(window, "open").mockReturnValue(tab as unknown as Window);
    const { user } = renderWithProviders(<StoreLinkBar slug="nile" />);
    await user.click(await screen.findByRole("button", { name: /Preview store/ }));
    await user.click((await screen.findAllByRole("menuitem"))[1]!);
    await waitFor(() => expect(tab.location.href).toBe("https://nile.zimos.co/?storePreview=tok"));
    open.mockRestore();
  });
});
