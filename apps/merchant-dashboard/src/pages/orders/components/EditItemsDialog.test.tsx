import { beforeEach, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import { ordersPreviewItems, ordersUpdateItems, type Order } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { EditItemsButton } from "./EditItemsDialog";

vi.mock("@store-builder/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@store-builder/api-client")>()),
  ordersPreviewItems: vi.fn(),
  ordersUpdateItems: vi.fn(),
}));
vi.mock("@/lib/apiClient", () => ({ apiClient: { listProducts: vi.fn().mockResolvedValue({ products: [] }) } }));

const totals = (totalAmount: string) => ({ subtotalAmount: totalAmount, discountAmount: "0", shippingAmount: "0", taxAmount: "0", totalAmount });
const burger = (id: string, size: string, price: string) => ({
  id,
  productId: "p1",
  variantId: "v1",
  offerId: null,
  productNameSnapshot: "Burger",
  variantOptionsSnapshot: null,
  offerNameSnapshot: null,
  optionsSnapshot: [{ groupId: "g1", groupName: "Size", choices: [{ choiceId: size, name: size, priceDeltaAmount: 0 }] }],
  quantity: 1,
  unitPriceAmount: price,
  lineTotalAmount: price,
});
const order = fake<Order>({
  id: "o1",
  orderNumber: "A-1",
  currency: "EGP",
  items: [burger("small", "Small", "10000"), burger("large", "Large", "13000")],
  amountPaid: "0",
  cancelledAt: null,
  confirmationState: "pending",
  fulfillmentState: "unfulfilled",
  shipments: [],
});

beforeEach(() => {
  vi.mocked(ordersPreviewItems).mockResolvedValue(
    fake({
      currency: "EGP",
      before: totals("23000"),
      after: totals("23000"),
      differenceAmount: "0",
      items: [
        { id: "small", variantId: "v1", offerId: null, lineTotalAmount: "10000" },
        { id: "large", variantId: "v1", offerId: null, lineTotalAmount: "13000" },
      ],
    })
  );
  vi.mocked(ordersUpdateItems).mockResolvedValue(fake({}));
});

it("tells two lines of one product apart by their choices, and saves both", async () => {
  const { user } = renderWithProviders(<EditItemsButton order={order} onChanged={() => undefined} />);
  await user.click(screen.getByRole("button", { name: "Edit items" }));

  expect(screen.getByText("Burger · Size: Small")).toBeInTheDocument();
  const large = screen.getByText("Burger · Size: Large").closest("li") as HTMLElement;
  await waitFor(() => expect(large).toHaveTextContent("130"));

  const save = screen.getByRole("button", { name: "Save items" });
  await waitFor(() => expect(save).toBeEnabled());
  await user.click(save);
  await waitFor(() =>
    expect(vi.mocked(ordersUpdateItems).mock.calls[0]?.[3]).toEqual([
      { orderItemId: "small", variantId: "v1", quantity: 1 },
      { orderItemId: "large", variantId: "v1", quantity: 1 },
    ])
  );
});
