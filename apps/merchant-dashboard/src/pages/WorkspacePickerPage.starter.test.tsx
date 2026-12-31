import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { api, authMock, fake, testWorkspace, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { WorkspacePickerPage } from "./WorkspacePickerPage";

vi.mock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), STARTER_STORE_ENABLED: true }));
const startStore = vi.hoisted(() => vi.fn());
vi.mock("./website/gallery/starterStore", () => ({ startStore }));

async function createStore({ draft = false, confirmed = true } = {}) {
  workspaceMock.workspaces = [];
  authMock.confirmed = confirmed;
  api.getSignupOptions.mockResolvedValue(fake({}));
  api.request.mockResolvedValue({ workspace: testWorkspace } as never);
  api.listPublicPlans.mockResolvedValue([]);
  api.checkWorkspaceSlug.mockResolvedValue(fake({ available: true }));
  api.getWorkspaceAccess.mockResolvedValue(fake({ draft }));
  renderWithProviders(<WorkspacePickerPage />, { route: "/workspaces" });
  fireEvent.click(within(await screen.findByRole("group", { name: "What does your store sell?" })).getByRole("radio", { name: "Beauty & care" }));
  fireEvent.change(screen.getByLabelText("Store name"), { target: { value: "Nile Shop" } });
  const button = screen.getByRole("button", { name: "Create store" });
  await waitFor(() => expect(button).toBeEnabled());
  fireEvent.click(button);
}

describe("a new store's first site", () => {
  beforeEach(() => {
    startStore.mockReset();
  });

  it("is its trade's template, published, before the store's link is shown", async () => {
    const saved = fake<Workspace>({ ...testWorkspace, themeSettings: { xsLook: "03" } });
    startStore.mockResolvedValue(saved);
    await createStore();
    expect(await screen.findByText(/ is live$/)).toBeInTheDocument();
    expect(startStore).toHaveBeenCalledWith(testWorkspace, "beauty", { publish: true });
    expect(workspaceMock.applySavedWorkspace).toHaveBeenCalledWith(saved);
    expect(screen.getByText(/It opened with sample products/)).toBeInTheDocument();
  });

  it("asks what it sells before making it, since the store opens by the answer", async () => {
    workspaceMock.workspaces = [];
    api.getSignupOptions.mockResolvedValue(fake({}));
    api.listPublicPlans.mockResolvedValue([]);
    api.checkWorkspaceSlug.mockResolvedValue(fake({ available: true }));
    renderWithProviders(<WorkspacePickerPage />, { route: "/workspaces" });
    fireEvent.change(await screen.findByLabelText("Store name"), { target: { value: "Nile Shop" } });
    expect(await screen.findByText(/ is available$/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create store" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: "Food & drinks" }));
    expect(screen.getByRole("button", { name: "Create store" })).toBeEnabled();
  });

  it.each([{ draft: true }, { confirmed: false }])("waits unpublished when the store may not publish yet: %o", async (state) => {
    startStore.mockResolvedValue(null);
    await createStore(state);
    await waitFor(() => expect(startStore).toHaveBeenCalledWith(testWorkspace, "beauty", { publish: false }));
  });

  it("does not stand in the way of the store when it can't be made", async () => {
    startStore.mockRejectedValue(new Error("offline"));
    await createStore();
    expect(await screen.findByText(/ is live$/)).toBeInTheDocument();
    expect(screen.queryByText(/It opened with sample products/)).not.toBeInTheDocument();
  });
});
