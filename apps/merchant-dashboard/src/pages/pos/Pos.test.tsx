import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import { ApiError, type PosLocation, type PosPreview, type PosProductSearch, type PosSale, type PosSaleInput, type Workspace } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { PosPage } from "./PosPage";
import { changeDue, quickAmounts, rememberLocation, rememberedLocation } from "./posTill";

const owner = {
  currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner", permissions: ["orders.manage", "discounts.manage"] }),
};
const cashier = {
  currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "order_operator", permissions: ["orders.manage"] }),
};

const main: PosLocation = { id: "loc_main", name: "Main", address: null, isDefault: true };
const shop: PosLocation = { id: "loc_shop", name: "Downtown shop", address: "12 Talaat Harb", isDefault: false };

const products: PosProductSearch = {
  location: { id: "loc_shop", name: "Downtown shop", isDefault: false },
  products: [
    {
      productId: "p1",
      name: "Linen shirt",
      imageUrl: null,
      variants: [
        { variantId: "v1", sku: "LS-M", barcode: null, optionValues: { Size: "M" }, priceAmount: 45_000, compareAtAmount: null, currency: "EGP", imageUrl: null, available: 2 },
        { variantId: "v2", sku: "LS-L", barcode: null, optionValues: { Size: "L" }, priceAmount: 45_000, compareAtAmount: null, currency: "EGP", imageUrl: null, available: 0 },
      ],
    },
  ],
};

const priced = (body: PosSaleInput): { preview: PosPreview } => {
  const quantity = body.items[0]?.quantity ?? 0;
  const subtotal = 45_000 * quantity;
  return {
    preview: {
      currency: "EGP",
      subtotalAmount: subtotal,
      discountAmount: 0,
      taxAmount: 0,
      totalAmount: subtotal,
      items: [{ variantId: "v1", name: "Linen shirt", options: { Size: "M" }, sku: "LS-M", quantity, unitPriceAmount: 45_000, lineTotalAmount: subtotal }],
    },
  };
};

const sale: PosSale = {
  orderId: "ord_1",
  orderNumber: "ZM-1042",
  createdAt: "2026-12-22T12:00:00.000Z",
  currency: "EGP",
  subtotalAmount: 90_000,
  discountAmount: 0,
  taxAmount: 0,
  totalAmount: 90_000,
  paymentMethod: "cash",
  cashReceivedAmount: 100_000,
  changeAmount: 10_000,
  location: { id: "loc_shop", name: "Downtown shop" },
  cashier: { id: "u1", name: "Mona" },
  customer: { name: "Walk-in customer", phone: null },
  items: [{ variantId: "v1", name: "Linen shirt", options: { Size: "M" }, sku: "LS-M", quantity: 2, unitPriceAmount: 45_000, lineTotalAmount: 90_000 }],
};

const backend = (extra: Record<string, unknown> = {}) =>
  fakeBackend({
    "GET /pos/locations": { locations: [main, shop] },
    "GET /pos/products": products,
    "POST /pos/sales/preview": (call: { body?: unknown }) => priced(call.body as PosSaleInput),
    "POST /pos/sales": { sale },
    ...extra,
  });

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("the till's arithmetic", () => {
  it("works out the change, negative while the customer is short", () => {
    expect(changeDue(100_000, 90_000)).toBe(10_000);
    expect(changeDue(80_000, 90_000)).toBe(-10_000);
  });

  it("offers the exact sum and the next round notes above it", () => {
    expect(quickAmounts(43_500)).toEqual([43_500, 45_000, 50_000, 60_000]);
    expect(quickAmounts(90_000)).toEqual([90_000, 100_000]);
    expect(quickAmounts(0)).toEqual([]);
  });

  it("remembers the location per store, and skips the choice with one location", () => {
    expect(rememberedLocation("ws_1", [main, shop])).toBeNull();
    rememberLocation("ws_1", "loc_shop");
    expect(rememberedLocation("ws_1", [main, shop])).toEqual(shop);
    expect(rememberedLocation("ws_2", [main, shop])).toBeNull();
    // A remembered location that was archived since is asked again.
    expect(rememberedLocation("ws_1", [main])).toEqual(main);
  });
});

describe("PosPage", () => {
  it("rings up a cash sale: location, search, add, change due, charge, receipt", async () => {
    const calls = backend();
    const { user } = renderWithProviders(<PosPage />, { workspace: owner });

    await user.click(await screen.findByRole("button", { name: /Downtown shop/ }));
    expect(localStorage.getItem("zimos.pos.location.ws_1")).toBe("loc_shop");
    expect(screen.getByText("Selling from Downtown shop")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox"), "linen");
    await waitFor(() => expect(callsTo(calls, "GET", "/pos/products").some((c) => c.path.includes("q=linen"))).toBe(true));
    expect(callsTo(calls, "GET", "/pos/products")[0].path).toContain("locationId=loc_shop");

    // None left at this location: shown, not sellable.
    expect(await screen.findByRole("button", { name: "Add Linen shirt Size: L" })).toBeDisabled();
    const addM = screen.getByRole("button", { name: "Add Linen shirt Size: M" });
    await user.click(addM);
    await user.click(addM);
    // Two here, two in the sale: no more.
    expect(addM).toBeDisabled();
    expect(screen.getByRole("button", { name: "One more: Linen shirt" })).toBeDisabled();

    await waitFor(() => expect(screen.getByTestId("pos-total")).toHaveTextContent("900"));
    await user.type(screen.getByLabelText(/Cash received/), "800");
    expect(await screen.findByText(/100.*short/)).toBeInTheDocument();
    expect(screen.getByTestId("pos-charge-bar")).not.toBeDisabled(); // takes the member to the payment
    await user.click(screen.getByTestId("pos-charge-bar"));
    expect(callsTo(calls, "POST", "/pos/sales")).toHaveLength(0);

    await user.clear(screen.getByLabelText(/Cash received/));
    await user.type(screen.getByLabelText(/Cash received/), "1000");
    expect(await screen.findByText("Change due")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("100");

    await user.click(screen.getByTestId("pos-charge-bar"));
    await waitFor(() => expect(callsTo(calls, "POST", "/pos/sales")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/pos/sales")[0].body).toEqual({
      locationId: "loc_shop",
      items: [{ variantId: "v1", quantity: 2 }],
      paymentMethod: "cash",
      cashReceivedAmount: 100_000,
    });
    const [, options] = api.request.mock.calls.find(([path, opts]) => String(path).endsWith("/pos/sales") && (opts as { method?: string })?.method === "POST")!;
    expect((options as { headers: Record<string, string> }).headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/);

    const receipt = await screen.findByRole("article", { name: "Receipt" });
    expect(within(receipt).getByText("Order ZM-1042")).toBeInTheDocument();
    expect(within(receipt).getByText("Rang up by Mona")).toBeInTheDocument();
    expect(within(receipt).getByText("Change due")).toBeInTheDocument();
    expect(screen.getByText("Open the order").closest("a")).toHaveAttribute("href", "/orders/ord_1");

    await user.click(screen.getByRole("button", { name: "New sale" }));
    expect(await screen.findByText("Add products to start a sale.")).toBeInTheDocument();
  });

  it("opens at the location this device remembered", async () => {
    rememberLocation("ws_1", "loc_shop");
    const calls = backend();
    renderWithProviders(<PosPage />, { workspace: owner });
    expect(await screen.findByText("Selling from Downtown shop")).toBeInTheDocument();
    await waitFor(() => expect(callsTo(calls, "GET", "/pos/products")[0].path).toContain("locationId=loc_shop"));
  });

  it("shows on the sale's own line what is left when the stock moved under it", async () => {
    rememberLocation("ws_1", "loc_shop");
    backend({
      "POST /pos/sales": () => {
        throw new ApiError("x", 409, "INSUFFICIENT_STOCK_AT_LOCATION", [{ variantId: "v1", requested: 2, free: 1 }]);
      },
    });
    const { user } = renderWithProviders(<PosPage />, { workspace: owner });
    const add = await screen.findByRole("button", { name: "Add Linen shirt Size: M" });
    await user.click(add);
    await user.click(add);
    await user.click(screen.getByRole("radio", { name: "Card" }));
    await waitFor(() => expect(screen.getByTestId("pos-charge-bar")).toHaveTextContent("900"));
    await user.click(screen.getByTestId("pos-charge-bar"));
    expect(await screen.findByText(/Only 1/)).toBeInTheDocument();
  });

  it("records a card sale with no cash received", async () => {
    rememberLocation("ws_1", "loc_shop");
    const calls = backend();
    const { user } = renderWithProviders(<PosPage />, { workspace: owner });
    await user.click(await screen.findByRole("button", { name: "Add Linen shirt Size: M" }));
    await user.click(screen.getByRole("radio", { name: "Card" }));
    await waitFor(() => expect(screen.getByTestId("pos-charge-bar")).toHaveTextContent("Charge"));
    await user.click(screen.getByTestId("pos-charge-bar"));
    await waitFor(() => expect(callsTo(calls, "POST", "/pos/sales")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/pos/sales")[0].body).toEqual({ locationId: "loc_shop", items: [{ variantId: "v1", quantity: 1 }], paymentMethod: "card" });
  });

  it("prices the sale again for a whole phone, not for its first digits or the name, and charges with both", async () => {
    rememberLocation("ws_1", "loc_shop");
    const calls = backend();
    const { user } = renderWithProviders(<PosPage />, { workspace: owner });
    await user.click(await screen.findByRole("button", { name: "Add Linen shirt Size: M" }));
    const previews = () => callsTo(calls, "POST", "/pos/sales/preview");
    await waitFor(() => expect(previews()).toHaveLength(1));

    const settle = () => act(() => new Promise((done) => setTimeout(done, 400)));
    await user.type(screen.getByLabelText(/^Phone/), "0101");
    await settle();
    await user.type(screen.getByLabelText(/^Name/), "Mona Ali");
    await settle();
    expect(previews()).toHaveLength(1);

    await user.type(screen.getByLabelText(/^Phone/), "2345678");
    await waitFor(() => expect(previews()).toHaveLength(2));
    expect((previews()[1].body as PosSaleInput).customer).toEqual({ phone: "01012345678" });

    await user.click(screen.getByRole("radio", { name: "Card" }));
    await waitFor(() => expect(screen.getByTestId("pos-charge-bar")).toHaveTextContent("Charge"));
    await user.click(screen.getByTestId("pos-charge-bar"));
    await waitFor(() => expect(callsTo(calls, "POST", "/pos/sales")).toHaveLength(1));
    expect((callsTo(calls, "POST", "/pos/sales")[0].body as PosSaleInput).customer).toEqual({ phone: "01012345678", fullName: "Mona Ali" });
  });

  it("offers a price change and a typed discount only with discounts.manage", async () => {
    rememberLocation("ws_1", "loc_shop");
    backend();
    const { user } = renderWithProviders(<PosPage />, { workspace: cashier });
    await user.click(await screen.findByRole("button", { name: "Add Linen shirt Size: M" }));
    expect(screen.queryByRole("button", { name: "Change price" })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^Discount$/)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Discount code/)).toBeInTheDocument();
  });

  it("reads in Arabic", async () => {
    backend();
    renderWithProviders(<PosPage />, { workspace: owner, locale: "ar" });
    expect(await screen.findByText("من أي مكان تبيع؟")).toBeInTheDocument();
  });
});

describe("the menu entry", () => {
  async function navWith(on: Record<string, boolean>) {
    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), ...on }));
    const nav = await import("@/lib/navigation");
    vi.doUnmock("@/lib/features");
    return nav;
  }
  const keys = (nav: typeof import("@/lib/navigation")) => nav.NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key as string));

  it("is there only while the switch is on, for members who can take orders", async () => {
    expect(keys(await navWith({ POS_ENABLED: false }))).not.toContain("pos");
    const on = await navWith({ POS_ENABLED: true });
    expect(keys(on)).toContain("pos");
    const entry = on.NAV_ITEMS.find((item) => item.key === "pos");
    expect(entry?.to).toBe("/pos");
    expect(entry?.requires).toEqual(["orders.manage"]);
    expect(on.NAV_LABELS.ar.pos).toBe("نقطة البيع");
  });
});
