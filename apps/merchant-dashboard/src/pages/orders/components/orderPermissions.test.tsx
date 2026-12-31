import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import type { Order, Permission, Workspace } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { EditItemsButton } from "./EditItemsDialog";
import { FulfillButton } from "./FulfillAndRefundLines";
import { OrderActions } from "./OrderActions";
import { OrderMetaActions } from "./OrderHeaderTools";
import { OrderNotesCard } from "./OrderNotesCard";
import { OrderTagsCard } from "./OrderTagsCard";
import { StatusChanger } from "./StatusChanger";
import { WhatsappConfirmButton } from "./WhatsappConfirmButton";

// Each button of the order page is offered to whoever the server would let use
// it, by the role's permissions: a role the store made itself counts as much
// as the built-in ones.

const order = fake<Order>({
  id: "o1",
  orderNumber: "A-1",
  currency: "EGP",
  stage: "ready_to_ship",
  nextStages: ["shipped", "pending_confirmation"],
  confirmationState: "pending",
  fulfillmentState: "unfulfilled",
  cancelledAt: null,
  amountPaid: "0",
  amountRefunded: "0",
  totalAmount: "25000",
  paymentMethod: "cod",
  tags: ["vip"],
  items: [{ id: "i1", productNameSnapshot: "Mug", quantity: 1, unitPrice: "25000" }],
  shipments: [],
  contactSnapshot: { fullName: "Mona", phone: "01012345678" },
  shippingAddressSnapshot: { country: "EG", city: "Dokki", addressLine: "5 Tahrir St" },
});

function open(permissions: Permission[]) {
  const done = () => undefined;
  renderWithProviders(
    <>
      <OrderActions order={order} onChanged={done} papers={<OrderMetaActions order={order} onChanged={done} />}>
        <EditItemsButton order={order} onChanged={done} />
        <WhatsappConfirmButton order={order} onChanged={done} />
        <FulfillButton order={order} onChanged={done} />
      </OrderActions>
      <StatusChanger order={order} onChanged={done} />
      <OrderTagsCard order={order} onChanged={done} />
      <OrderNotesCard order={order} onChanged={done} />
    </>,
    { workspace: { currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile", role: "night_shift", settings: {}, permissions }) } }
  );
}
const names = () => screen.getAllByRole("button").map((b) => b.getAttribute("aria-label") || b.textContent);

beforeEach(() => {
  fakeBackend({ "GET /notes": { notes: [] }, "GET /tags": { tags: [] } });
  api.listCarriers.mockResolvedValue(fake({ carriers: [] }));
});

describe("the order page's buttons", () => {
  it("are all there for a role that manages orders, whatever it is called", async () => {
    open(["orders.view", "orders.manage"]);
    expect(await screen.findByText("vip")).toBeInTheDocument();
    expect(names()).toEqual(expect.arrayContaining(["Cancel order", "Edit address / notes", "Change status"]));
    expect(screen.getByRole("button", { name: /vip/ })).toBeInTheDocument();
    expect(document.querySelector("form")).not.toBeNull();
  });

  it("are left out for one that only reads orders", async () => {
    open(["orders.view"]);
    expect(await screen.findByText("vip")).toBeInTheDocument();
    for (const name of [/cancel/i, /edit/i, /change status/i, /fulfil/i, /whatsapp/i, /vip/]) expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    expect(document.querySelector("form")).toBeNull();
  });
});
