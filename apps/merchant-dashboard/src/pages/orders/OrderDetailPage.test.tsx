import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import type { Order, Workspace } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OrderDetailPage } from "./OrderDetailPage";

const ORDER = fake<Order>({
  id: "o_1",
  orderNumber: "1043",
  stage: "pending_confirmation",
  confirmationState: "pending",
  financialState: "pending",
  fulfillmentState: "unfulfilled",
  paymentMethod: "cod",
  currency: "EGP",
  subtotalAmount: "10000",
  discountAmount: "0",
  shippingAmount: "0",
  taxAmount: "0",
  totalAmount: "10000",
  isSeen: false,
  riskFlags: [],
  nextStages: [],
  items: [],
  shipments: [],
  createdAt: "2026-12-30T10:00:00.000Z",
  updatedAt: "2026-12-30T10:00:00.000Z",
});

function open(permissions: string[]) {
  renderWithProviders(<OrderDetailPage />, {
    route: "/orders/o_1",
    path: "/orders/:orderId",
    workspace: { currentWorkspace: fake<Workspace>({ ...testWorkspace, permissions }) },
  });
}

const asked = (path: string) => api.request.mock.calls.filter(([url]) => String(url).endsWith(path)).length;

describe("what opening an order asks the server", () => {
  beforeEach(() => {
    api.getOrder.mockResolvedValue(ORDER);
    api.request.mockImplementation((async (url: string) =>
      url.endsWith("/meta") ? { order: { id: "o_1", isSeen: true } } : new Promise<never>(() => undefined)) as never);
  });

  it("marks it seen without reading the page a second time", async () => {
    open(["orders.view", "orders.manage"]);
    expect(await screen.findByText("1043")).toBeInTheDocument();
    await waitFor(() => expect(asked("/orders/o_1/meta")).toBe(1));
    await new Promise((done) => setTimeout(done, 50));
    expect(api.getOrder).toHaveBeenCalledTimes(1);
    expect(asked("/orders/o_1/timeline")).toBe(1);
    expect(asked("/orders/o_1/meta")).toBe(1);
    expect(asked("/orders/tags")).toBe(1);
  });

  it("asks for the store's tags only for whoever may add one", async () => {
    open(["orders.view"]);
    expect(await screen.findByText("1043")).toBeInTheDocument();
    await waitFor(() => expect(asked("/orders/o_1/notes")).toBe(1));
    expect(asked("/orders/tags")).toBe(0);
  });
});
