import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { ApiError, type OrderPipeline } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OrdersListPage } from "../OrdersListPage";

// What is said about a saved view is what the server answered.

function open(routes: Record<string, unknown>) {
  api.listOrders.mockResolvedValue(fake({ orders: [], nextCursor: null }));
  api.getOrderPipeline.mockResolvedValue(fake<OrderPipeline>({ total: 3, stages: {} }));
  api.listCarriers.mockResolvedValue(fake({ carriers: [] }));
  const calls = fakeBackend(routes);
  return { calls, ...renderWithProviders(<OrdersListPage />, { route: "/orders?q=mona", workspace: { currentWorkspace: { ...testWorkspace, role: "owner", slug: "nile", settings: {} } } }) };
}

describe("saved views of the orders list", () => {
  it("does not say a view was saved when it was not, and keeps its name to try again", async () => {
    const { calls, user } = open({ "GET /saved-views": { views: [] }, "POST /saved-views": new ApiError("down", 500, "INTERNAL") });
    await user.click(await screen.findByRole("button", { name: /^Filters/ }));
    await user.click(await screen.findByRole("button", { name: "Save this view" }));
    await user.type(await screen.findByLabelText("View name"), "Mona");
    await user.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(callsTo(calls, "POST", "/saved-views")).toHaveLength(1));
    expect(screen.getByLabelText("View name")).toHaveValue("Mona");
    expect(screen.queryByText(/saved\.?$/i)).not.toBeInTheDocument();
  });

  it("keeps a view on the list when deleting it failed", async () => {
    const { calls, user } = open({
      "GET /saved-views": { views: [{ id: "v1", scope: "orders", name: "Mona", query: "q=mona" }] },
      "DELETE /saved-views/v1": new ApiError("down", 500, "INTERNAL"),
    });
    await user.click(await screen.findByRole("button", { name: /^Filters/ }));
    await user.click(await screen.findByRole("button", { name: /delete/i }));
    await waitFor(() => expect(callsTo(calls, "DELETE", "/saved-views/v1")).toHaveLength(1));
    expect((await screen.findAllByText("Mona")).length).toBeGreaterThan(0);
    expect(screen.queryByText(/deleted/i)).not.toBeInTheDocument();
  });
});
