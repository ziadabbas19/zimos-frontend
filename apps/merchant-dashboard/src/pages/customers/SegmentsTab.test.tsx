import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Product } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SegmentsTab } from "./SegmentsTab";

const segment = { id: "seg_1", name: "Shirt buyers", description: null, rules: { productIds: ["p_old", "p_new"] }, contactCount: 4, createdAt: "2026-12-01T10:00:00.000Z", updatedAt: "2026-12-01T10:00:00.000Z" };

describe("a segment's products", () => {
  it("keeps the ones the list on screen does not hold, and finds any of the store's by its name", async () => {
    // The first page of the catalogue knows one of the two; the other is an older product.
    api.listCollections.mockResolvedValue([]);
    api.listProducts.mockImplementation((async (_ws: string, params: { q?: string }) => ({
      products: [params.q ? fake<Product>({ id: "p_bag", name: "Bag" }) : fake<Product>({ id: "p_new", name: "New shirt" })],
      nextCursor: null,
    })) as never);
    const calls = fakeBackend({
      "GET /segments": { segments: [segment] },
      "POST /segments/preview": { total: 4, consenting: 2 },
      "PATCH /segments/seg_1": { segment },
    });
    const { user } = renderWithProviders(<SegmentsTab onView={() => undefined} />, { workspace: { currentWorkspace: { ...testWorkspace, role: "owner", settings: {} } } });
    await user.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByRole("searchbox", { name: "Search products" }), "bag");
    await user.click(await within(dialog).findByRole("checkbox", { name: /Bag/ }));
    await user.click(within(dialog).getByRole("button", { name: /^Save/ }));
    await waitFor(() => expect(callsTo(calls, "PATCH", "/segments/seg_1")).toHaveLength(1));
    expect((callsTo(calls, "PATCH", "/segments/seg_1")[0].body as { rules: { productIds: string[] } }).rules.productIds).toEqual(["p_old", "p_new", "p_bag"]);
  });

  it("offers no change to a role that only reads customers", async () => {
    fakeBackend({ "GET /segments": { segments: [segment] } });
    renderWithProviders(<SegmentsTab onView={() => undefined} />, { workspace: { currentWorkspace: { ...testWorkspace, role: "analyst_2", permissions: ["customers.view"], settings: {} } } });
    expect(await screen.findByText("Shirt buyers")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
  });
});
