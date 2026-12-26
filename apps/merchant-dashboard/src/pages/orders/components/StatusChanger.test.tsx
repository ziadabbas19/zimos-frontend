import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Order, OrderStage } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OrderStatusDialog } from "./StatusChanger";

// The status dialog offers what the server says the order may be moved to
// (`nextStages`): one way back from cancelled is "Reopen", any other set is a
// choice of statuses, back as well as forward.

const open = async (stage: OrderStage, nextStages: OrderStage[]) => {
  api.getOrder.mockResolvedValue(fake<Order>({ id: "o1", orderNumber: "ORD-1", stage, ...{ nextStages }, shipments: [], paymentMethod: "cod" }));
  const view = renderWithProviders(<OrderStatusDialog orderId="o1" orderNumber="ORD-1" onClose={() => undefined} onChanged={() => undefined} />);
  await screen.findByRole("dialog", { name: /ORD-1/ });
  return view;
};

beforeEach(() => vi.clearAllMocks());

describe("OrderStatusDialog", () => {
  it("reopens a cancelled order that has one way back", async () => {
    await open("cancelled", ["pending_confirmation"]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Reopen the order" })).toBeInTheDocument());
    expect(screen.queryByLabelText("Move to")).not.toBeInTheDocument();
  });

  it("offers every status, by its own name, to an order that may go anywhere", async () => {
    const { user } = await open("delivered", ["returned", "pending_confirmation", "ready_to_ship", "shipped", "cancelled"]);
    const list = await screen.findByLabelText("Move to");
    expect(within(list).getAllByRole("option").map((o) => o.textContent)).toEqual(["Returned", "New", "Ready to ship", "Shipped", "Cancelled"]);
    // Going back before the shipping says what becomes of the shipment.
    await user.selectOptions(list, "ready_to_ship");
    expect(screen.getByText(/The shipment recorded for this order is cancelled/)).toBeInTheDocument();
    await user.selectOptions(list, "shipped");
    expect(screen.queryByText(/The shipment recorded for this order is cancelled/)).not.toBeInTheDocument();
  });

  it("names the statuses of a cancelled order that may go anywhere", async () => {
    await open("cancelled", ["pending_confirmation", "ready_to_ship", "delivered"]);
    const list = await screen.findByLabelText("Move to");
    expect(within(list).getAllByRole("option").map((o) => o.textContent)).toEqual(["New", "Ready to ship", "Delivered"]);
    expect(screen.getByRole("button", { name: "Change status" })).toBeInTheDocument();
  });
});
