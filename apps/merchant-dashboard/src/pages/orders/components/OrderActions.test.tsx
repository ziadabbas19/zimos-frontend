import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import type { Order } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { OrderActions } from "./OrderActions";
import { StatusChanger } from "./StatusChanger";

const order = (extra: Record<string, unknown> = {}) =>
  fake<Order>({
    id: "o1",
    orderNumber: "A-1",
    currency: "EGP",
    stage: "new",
    nextStages: ["confirmed", "cancelled"],
    fulfillmentState: "unfulfilled",
    cancelledAt: null,
    amountPaid: "0",
    amountRefunded: "0",
    totalAmount: "25000",
    shippingAddressSnapshot: { country: "EG", city: "Dokki", governorate: "Giza", addressLine: "5 Tahrir St" },
    ...extra,
  });

describe("editing an order's address", () => {
  it("does not save half an address, and says what is missing", async () => {
    const { user } = renderWithProviders(<OrderActions order={order()} onChanged={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Edit address / notes" }));
    const dialog = await screen.findByRole("dialog");
    await user.clear(within(dialog).getByLabelText(/^City/));
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));

    expect(await within(dialog).findByText("An address needs its country, its city and the address itself.")).toBeInTheDocument();
    expect(api.updateOrder).not.toHaveBeenCalled();
    expect(screen.queryByText("Order updated.")).not.toBeInTheDocument();
  });
});

describe("an order that came without a city", () => {
  it("still takes a note, its address left as it is", async () => {
    const { user } = renderWithProviders(
      <OrderActions order={order({ shippingAddressSnapshot: { country: "EG", city: "", addressLine: "5 Tahrir St" } })} onChanged={() => undefined} />
    );
    await user.click(screen.getByRole("button", { name: "Edit address / notes" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/note/i), "Call first");
    await user.click(within(dialog).getByRole("button", { name: "Save changes" }));
    expect(api.updateOrder).toHaveBeenCalledWith(expect.anything(), "o1", { notes: "Call first" });
  });
});

describe("the order's status button", () => {
  it("leaves cancelling to the page's own button", async () => {
    const { user } = renderWithProviders(<StatusChanger order={order({ nextStages: ["confirmed", "postponed", "cancelled"] })} onChanged={() => undefined} />);
    await user.click(screen.getByRole("button", { name: "Change status" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("option", { name: /cancel/i })).not.toBeInTheDocument();
  });

  it("is not there when cancelling was the only move", () => {
    renderWithProviders(<StatusChanger order={order({ nextStages: ["cancelled"] })} onChanged={() => undefined} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("says that it reopens a cancelled order, on the button and in the dialog", async () => {
    const { user } = renderWithProviders(
      <StatusChanger order={order({ stage: "cancelled", cancelledAt: "2026-12-01T10:00:00Z", nextStages: ["new"] })} onChanged={() => undefined} />
    );
    await user.click(screen.getByRole("button", { name: "Reopen the order" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByRole("combobox")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Reopen the order" })).toBeInTheDocument();
  });
});
