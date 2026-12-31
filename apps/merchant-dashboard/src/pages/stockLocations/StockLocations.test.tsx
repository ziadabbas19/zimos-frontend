import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { ApiError, type StockLocation, type StockTransferDetail, type Workspace } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LocationStockSection } from "@/pages/catalog/components/LocationStockSection";
import { StockLocationPage } from "./StockLocationPage";
import { StockLocationsPage } from "./StockLocationsPage";
import { StockTransfersPage } from "./StockTransfersPage";
import { StockTransferPage } from "./StockTransferPage";

const store = {
  currentWorkspace: fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role: "owner", permissions: ["inventory.view", "inventory.manage"] }),
};

const main: StockLocation = { id: "loc_main", name: "Main", address: null, isDefault: true, archivedAt: null, units: 37, createdAt: "2026-12-01T10:00:00.000Z" };
const shop: StockLocation = { id: "loc_shop", name: "Downtown shop", address: "12 Talaat Harb", isDefault: false, archivedAt: null, units: 5, createdAt: "2026-12-02T10:00:00.000Z" };

const transfer: StockTransferDetail = {
  id: "tr_1",
  number: 4,
  status: "in_transit",
  from: { id: "loc_main", name: "Main", isDefault: true },
  to: { id: "loc_shop", name: "Downtown shop", isDefault: false },
  note: null,
  lines: 2,
  units: { sent: 8, received: 0, lost: 0 },
  createdAt: "2026-12-20T10:00:00.000Z",
  sentAt: "2026-12-20T11:00:00.000Z",
  receivedAt: null,
  cancelledAt: null,
  createdBy: { id: "u1", name: "Mona" },
  sentBy: { id: "u1", name: "Mona" },
  receivedBy: null,
  items: [
    { id: "it_1", variantId: "v1", productId: "p1", productName: "Linen shirt", sku: null, optionValues: { Size: "M" }, quantity: 5, quantityReceived: null, lost: null, freeAtSource: null },
    { id: "it_2", variantId: "v2", productId: "p1", productName: "Linen shirt", sku: null, optionValues: { Size: "L" }, quantity: 3, quantityReceived: null, lost: null, freeAtSource: null },
  ],
};

describe("StockLocationsPage", () => {
  it("lists the locations with their units, the main one first with what it holds", async () => {
    const calls = fakeBackend({ "GET /stock-locations": { locations: [main, shop], inTransit: 6 } });
    renderWithProviders(<StockLocationsPage />, { workspace: store });
    expect(await screen.findByText("Downtown shop")).toBeInTheDocument();
    expect(screen.getByText("37 pieces")).toBeInTheDocument();
    expect(screen.getByText(/Holds every unit not placed at another location/)).toBeInTheDocument();
    expect(screen.getByText("6 pieces on their way between locations")).toBeInTheDocument();
    expect(callsTo(calls, "GET", "/workspaces/ws_1/stock-locations")).toHaveLength(1);
  });

  it("offers no archive for a location that still holds units", async () => {
    fakeBackend({ "GET /stock-locations": { locations: [main, shop], inTransit: 0 } });
    renderWithProviders(<StockLocationsPage />, { workspace: store });
    await screen.findByText("Downtown shop");
    const archive = screen.getAllByRole("button", { name: "Archive" });
    expect(archive).toHaveLength(1);
    expect(archive[0]).toBeDisabled();
  });

  it("adds a location by its name", async () => {
    const calls = fakeBackend({
      "GET /stock-locations": { locations: [main], inTransit: 0 },
      "POST /stock-locations": { location: { ...shop, id: "loc_wh", name: "Warehouse", units: 0 } },
    });
    const { user } = renderWithProviders(<StockLocationsPage />, { workspace: store });
    await screen.findByRole("link", { name: "Main" });
    await user.click(screen.getAllByRole("button", { name: "Add location" })[0]);
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getByLabelText(/Name/), "Warehouse");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(callsTo(calls, "POST", "/workspaces/ws_1/stock-locations")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/stock-locations")[0].body).toEqual({ name: "Warehouse", address: null });
  });

  it("reads in Arabic", async () => {
    fakeBackend({ "GET /stock-locations": { locations: [main], inTransit: 0 } });
    renderWithProviders(<StockLocationsPage />, { workspace: store, locale: "ar" });
    expect(await screen.findByText("لا توجد أماكن أخرى بعد")).toBeInTheDocument();
  });
});

describe("StockLocationPage", () => {
  const line = (variantId: string, productName: string, quantity: number, free: number) => ({ variantId, productId: `p_${variantId}`, productName, sku: null, optionValues: null, quantity, free });
  const shirt = (quantity: number, free: number) => line("v_shirt", "Linen shirt", quantity, free);
  const asked = (path: string) => new URLSearchParams(path.split("?")[1]).get("q");

  it("says what is already here of a product to place, though the list above is searched for something else", async () => {
    const calls = fakeBackend({
      "GET /stock-locations": { locations: [main, shop], inTransit: 0 },
      "GET /stock-locations/loc_shop/stock": ({ path }: { path: string }) => ({
        location: shop,
        items: asked(path) === "bag" ? [line("v_bag", "Bag", 2, 2)] : [shirt(20, 20)],
      }),
      "GET /stock-locations/loc_main/stock": { location: main, items: [shirt(15, 15)] },
      "PUT /stock-locations/loc_shop/stock/v_shirt": { variantId: "v_shirt", quantity: 25, defaultQuantity: 10 },
    });
    const { user } = renderWithProviders(<StockLocationPage />, { workspace: store, route: "/stock-locations/loc_shop", path: "/stock-locations/:locationId" });
    const [listSearch, placeSearch] = await waitFor(() => {
      const boxes = screen.getAllByRole("searchbox");
      expect(boxes).toHaveLength(2);
      return boxes;
    });
    await user.type(listSearch, "bag");
    expect(await screen.findByText("Bag")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText("Linen shirt")).not.toBeInTheDocument());
    await user.type(placeSearch, "shirt");

    const row = (await screen.findByText("Linen shirt")).closest("li")!;
    expect(within(row).getByText(/20 pieces|: 20/)).toBeInTheDocument();
    // Setting a quantity replaces what is there: the field starts from it, not from nothing.
    expect(within(row).getByRole("spinbutton")).toHaveValue(20);
    expect(callsTo(calls, "GET", "/loc_shop/stock").some(({ path }) => asked(path) === "shirt")).toBe(true);
  });
});

describe("transfers", () => {
  it("sends the draft it already saved when the first sending failed, instead of making a second one", async () => {
    let sends = 0;
    const calls = fakeBackend({
      "GET /stock-locations": { locations: [main, shop], inTransit: 0 },
      "GET /stock-locations/loc_main/stock": { location: main, items: [{ variantId: "v1", productId: "p1", productName: "Linen shirt", sku: null, optionValues: null, quantity: 9, free: 9 }] },
      "POST /stock-transfers": { transfer: { ...transfer, id: "tr_9", status: "draft" } },
      "PATCH /stock-transfers/tr_9": { transfer: { ...transfer, id: "tr_9", status: "draft" } },
      "POST /stock-transfers/tr_9/send": () => ((sends += 1) === 1 ? new ApiError("down", 500, "INTERNAL") : { transfer: { ...transfer, id: "tr_9" } }),
    });
    const { user } = renderWithProviders(<StockTransferPage />, { workspace: store, route: "/stock-transfers/new", path: "/stock-transfers/:transferId" });
    await waitFor(() => expect(screen.getAllByRole("combobox")).toHaveLength(2));
    const [from, to] = screen.getAllByRole("combobox");
    await user.selectOptions(from, "loc_main");
    await user.selectOptions(to, "loc_shop");
    await user.click(await screen.findByRole("button", { name: "Add" }));

    const send = async () => {
      await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Send" }));
    };
    await user.click(screen.getByRole("button", { name: "Send" }));
    await send();
    await waitFor(() => expect(sends).toBe(1));
    await send();
    await waitFor(() => expect(sends).toBe(2));
    expect(callsTo(calls, "POST", "/stock-transfers")).toHaveLength(1);
    expect(callsTo(calls, "PATCH", "/stock-transfers/tr_9")).toHaveLength(1);
  });

  it("lists transfers with their lost units in view", async () => {
    fakeBackend({
      "GET /stock-transfers": {
        transfers: [{ ...transfer, status: "received", units: { sent: 8, received: 6, lost: 2 }, receivedAt: "2026-12-21T09:00:00.000Z" }],
        nextBefore: null,
      },
    });
    renderWithProviders(<StockTransfersPage />, { workspace: store });
    expect(await screen.findByText("Transfer #4")).toBeInTheDocument();
    expect(screen.getByText("Main → Downtown shop")).toBeInTheDocument();
    expect(screen.getByText("Lost: 2 pieces")).toBeInTheDocument();
  });

  it("receives with what arrived per line; the rest is shown as lost", async () => {
    const calls = fakeBackend({
      "GET /stock-locations": { locations: [main, shop], inTransit: 8 },
      "GET /stock-transfers/tr_1": { transfer },
      "POST /stock-transfers/tr_1/receive": {
        transfer: {
          ...transfer,
          status: "received",
          units: { sent: 8, received: 7, lost: 1 },
          receivedAt: "2026-12-21T09:00:00.000Z",
          items: [
            { ...transfer.items[0], quantityReceived: 4, lost: 1 },
            { ...transfer.items[1], quantityReceived: 3, lost: 0 },
          ],
        },
      },
    });
    const { user } = renderWithProviders(<StockTransferPage />, { workspace: store, route: "/stock-transfers/tr_1", path: "/stock-transfers/:transferId" });
    const field = await screen.findByLabelText("Units received of Linen shirt · Size: M");
    expect(field).toHaveValue(5);
    await user.clear(field);
    await user.type(field, "4");
    expect(await screen.findByText("Counted as lost: 1 piece.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Receive" }));

    await waitFor(() => expect(callsTo(calls, "POST", "/stock-transfers/tr_1/receive")).toHaveLength(1));
    expect(callsTo(calls, "POST", "/receive")[0].body).toEqual({
      items: [
        { itemId: "it_1", quantityReceived: 4 },
        { itemId: "it_2", quantityReceived: 3 },
      ],
    });
    expect(await screen.findByText("Sent and never arrived: 1 piece. Taken off your stock.")).toBeInTheDocument();
  });
});

describe("LocationStockSection", () => {
  it("splits each variant over the locations, with the main location's remainder and what is in transit", async () => {
    fakeBackend({
      "GET /stock-locations/products/p1": {
        locations: [
          { id: "loc_main", name: "Main", isDefault: true },
          { id: "loc_shop", name: "Downtown shop", isDefault: false },
        ],
        variants: [{ variantId: "v1", sku: null, optionValues: { Size: "M" }, stockOnHand: 10, reservedStock: 2, inTransit: 3, quantities: { loc_main: 4, loc_shop: 3 } }],
      },
    });
    renderWithProviders(<LocationStockSection productId="p1" stockKey="v1:10" order={["v1"]} />, { workspace: store });
    const table = await screen.findByRole("table");
    expect(within(table).getByText("Size: M")).toBeInTheDocument();
    expect(within(table).getByText("In transit")).toBeInTheDocument();
    expect(within(table).getByText("Held by orders: 2")).toBeInTheDocument();
    expect(within(table).getByText("10")).toBeInTheDocument();
  });
});

describe("the switch", () => {
  afterEach(() => {
    vi.doUnmock("@/lib/features");
  });

  it("keeps the menu entries out while off, and adds both while on", async () => {
    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), STOCK_LOCATIONS_ENABLED: false }));
    const off = await import("@/lib/navigation");
    const offKeys = off.NAV_GROUPS.flatMap((g) => g.items.map((i) => i.key as string));
    expect(offKeys).not.toContain("stockLocations");
    expect(offKeys).not.toContain("stockTransfers");

    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), STOCK_LOCATIONS_ENABLED: true }));
    const on = await import("@/lib/navigation");
    expect(on.NAV_ITEMS.find((i) => i.key === "stockLocations")?.to).toBe("/stock-locations");
    expect(on.NAV_ITEMS.find((i) => i.key === "stockTransfers")?.requires).toEqual(["inventory.view"]);
    expect(on.NAV_LABELS.ar.stockLocations).toBe("أماكن التخزين");
  });

  it("leaves the two reports out of the analytics list while off", async () => {
    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), STOCK_LOCATIONS_ENABLED: false }));
    const { LIST_REPORTS } = await import("@/pages/analytics/board/listReports");
    expect(LIST_REPORTS.map((d) => d.id)).not.toContain("stock_by_location");
    expect(LIST_REPORTS.map((d) => d.id)).not.toContain("transfers_over_time");
  });
});
