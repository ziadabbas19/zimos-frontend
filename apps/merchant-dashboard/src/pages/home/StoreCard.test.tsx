import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Website, Workspace } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { StoreCard } from "./StoreCard";

const site = fake<Website>({ id: "site_1", name: "Nile", status: "published" });

describe("the store on Home", () => {
  it("opens the editor of the store, and its pages", async () => {
    api.listWebsites.mockResolvedValue([site]);
    renderWithProviders(<StoreCard />);
    expect((await screen.findByText("Edit the store")).closest("a")).toHaveAttribute("href", "/website/site_1/edit");
    expect(screen.getByText("Pages").closest("a")).toHaveAttribute("href", "/store-settings/pages");
  });

  it("takes no room before there is a store: the setup guide leads there", async () => {
    api.listWebsites.mockResolvedValue([]);
    const { container } = renderWithProviders(<StoreCard />);
    await waitFor(() => expect(container.querySelector(".animate-pulse")).toBeNull());
    expect(container.querySelector("[data-slot=home-store]")).toBeNull();
  });

  it("is not read for a role that cannot edit the store", () => {
    renderWithProviders(<StoreCard />, { workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, permissions: ["orders.view"] }) } });
    expect(api.listWebsites).not.toHaveBeenCalled();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
