import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import { ApiError } from "@store-builder/api-client";
import { api, fake, testWorkspace } from "@/test/mocks";
import { callsTo, fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { UnsavedGuardProvider } from "@/lib/useUnsavedGuard";
import { DeliveryZonesSection } from "./DeliveryZonesSection";
import { ShippingProfilesSection } from "./ShippingProfilesSection";
import { ShippingTaxPage } from "./ShippingTaxPage";
import { WeightTiersSection } from "./WeightTiersSection";
import { CarrierConnectionsSection } from "./CarrierConnectionsSection";

/** What the shipping forms do with a price that was not typed, or not a price, and with work not saved yet. */

const owner = { currentWorkspace: { ...testWorkspace, role: "owner", defaultCurrency: "EGP" } };

const zone = { id: "z1", name: "Cairo", isActive: true, countries: ["EG"], regions: [], rates: [] };

describe("a shipping group's prices", () => {
  it("says which price is not an amount, and saves nothing", async () => {
    const calls = fakeBackend({ "GET /shipping/profiles": { profiles: [] }, "GET /shipping-profiles": { profiles: [] } });
    api.listProducts.mockResolvedValue(fake({ products: [], nextCursor: null }));
    const { user } = renderWithProviders(<ShippingProfilesSection />, { route: "/shipping", workspace: owner });

    const add = await screen.findAllByRole("button", { name: /group/i });
    await user.click(add[add.length - 1]);
    const dialog = await screen.findByRole("dialog");
    const [name, flat] = within(dialog).getAllByRole("textbox");
    await user.type(name, "Heavy");
    await user.type(flat, "60 pounds");
    await user.click(within(dialog).getByRole("button", { name: "Save" }));

    expect((await within(dialog).findAllByText("Enter a valid amount, or leave it blank.")).length).toBeGreaterThan(0);
    expect(calls.filter((call) => call.method !== "GET")).toHaveLength(0);
  });
});

describe("a rate by weight", () => {
  it("is not saved while the price above its last tier is blank", async () => {
    fakeBackend({});
    api.listShippingZones.mockResolvedValue(fake([zone] as never));
    api.listTaxRates.mockResolvedValue(fake([] as never));
    const { user } = renderWithProviders(<ShippingTaxPage />, { route: "/shipping?tab=rates", workspace: owner });

    await user.click(await screen.findByRole("button", { name: "Add rate" }));
    const dialog = await screen.findByRole("dialog");
    await user.type(within(dialog).getAllByRole("textbox")[0], "By weight");
    const type = within(dialog).getAllByRole("combobox")[0] as HTMLSelectElement;
    await user.selectOptions(type, "weight_based");
    await user.type(within(dialog).getByLabelText(/Up to/), "1000");
    await user.type(within(dialog).getAllByLabelText(/^Amount/)[0], "50");
    await user.click(within(dialog).getByRole("button", { name: "Add rate" }));

    expect(await within(dialog).findByText("Enter the price above the last tier. Write 0 to make it free.")).toBeInTheDocument();
    expect(api.createShippingRate).not.toHaveBeenCalled();
  });
});

describe("the weight tiers", () => {
  it("keeps a price typed in the grid when the default weight beside it is saved", async () => {
    const settings = {
      pricingMode: "rates",
      defaultItemWeightGrams: 500,
      variantsWithoutWeight: 0,
      tiers: [{ id: "t1", position: 1, fromGrams: 0, upToGrams: 1000 }],
      prices: [{ zoneId: "z1", tierId: "t1", amount: 4000 }],
    };
    api.getWeightTiers.mockResolvedValueOnce(fake(settings)).mockResolvedValue(fake({ ...settings, defaultItemWeightGrams: 750 }));
    api.updateWorkspace.mockResolvedValue(fake({}));
    const { user } = renderWithProviders(
      <WeightTiersSection zones={[fake(zone)]} workspace={null} currency="EGP" onWorkspaceChanged={vi.fn()} />,
      { route: "/shipping", workspace: owner }
    );

    const cell = await screen.findByLabelText(/^Cairo — /);
    await user.clear(cell);
    await user.type(cell, "65");
    const weight = screen.getByLabelText(/^Default item weight/);
    await user.clear(weight);
    await user.type(weight, "0.75");
    await user.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(api.getWeightTiers).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.getByLabelText(/^Default item weight/)).toHaveValue("0.75"));
    expect(screen.getByLabelText(/^Cairo — /)).toHaveValue("65");
  });
});

describe("the shipping prices", () => {
  const open = (pricingMode: string) => {
    fakeBackend({ "GET /delivery-zones": { zones: [] } });
    const settings = { pricingMode, defaultRateAmount: 5000, freeShippingThresholdAmount: null, governorateRates: {}, defaultCarrierCode: null };
    api.getShippingSettings.mockResolvedValue(fake({ settings, deliveryZonesEnabled: true, governorates: [{ code: "C", en: "Cairo", ar: "القاهرة" }], carriers: [] }));
    const rate = { id: "r1", name: "Standard", rateType: "flat", config: { amount: 2500 }, isActive: true };
    api.listShippingZones.mockResolvedValue(fake([{ ...zone, rates: [rate] }] as never));
    api.listTaxRates.mockResolvedValue(fake([] as never));
    return renderWithProviders(<ShippingTaxPage />, { route: "/shipping?tab=rates", workspace: { currentWorkspace: { ...owner.currentWorkspace, defaultCurrency: "SAR" } } });
  };

  it("are named in the store's own currency", async () => {
    const { container } = open("rates");
    expect(await screen.findByLabelText("Cairo")).toBeInTheDocument();
    expect(await screen.findByText(/SAR.*25/)).toBeInTheDocument();
    await waitFor(() => expect(container).not.toHaveTextContent(/EGP/));
  });

  it("say which of them applies first, by how the store prices shipping", async () => {
    const { unmount } = open("rates");
    expect(await screen.findByText(/^The first of these that is set is the price: .*the governorate's price, its zone's rate, then the default price\.$/)).toBeInTheDocument();
    unmount();
    open("weight_tiers");
    expect(await screen.findByText(/^The first of these that is set is the price: .*the zone's price for the order's weight, then the default price\.$/)).toBeInTheDocument();
  });
});

describe("a delivery zone", () => {
  const zones = [{ id: "d1", name: "Maadi", feeAmount: 3000, minOrderAmount: null, etaMinutes: null, active: true }];

  it("is deleted only after a yes", async () => {
    const calls = fakeBackend({ "GET /delivery-zones": { zones }, "DELETE /delivery-zones/d1": {} });
    api.getShippingSettings.mockResolvedValue(fake({ settings: { deliveryZonesEnabled: true }, deliveryZonesEnabled: true, governorates: [], carriers: [] }));
    const { user } = renderWithProviders(<DeliveryZonesSection currency="EGP" />, { route: "/shipping", workspace: owner });

    await user.click(await screen.findByRole("button", { name: "Delete" }));
    const question = await screen.findByRole("dialog", { name: "Delete “Maadi”?" });
    expect(callsTo(calls, "DELETE", "/d1")).toHaveLength(0);
    await user.click(within(question).getByRole("button", { name: "Delete" }));
    await waitFor(() => expect(callsTo(calls, "DELETE", "/d1")).toHaveLength(1));
  });

  it("half typed, asks before another section of the page takes its place", async () => {
    fakeBackend({ "GET /delivery-zones": { zones } });
    api.getShippingSettings.mockResolvedValue(fake({ settings: { deliveryZonesEnabled: true }, deliveryZonesEnabled: true, governorates: [], carriers: [] }));
    api.listShippingZones.mockResolvedValue(fake([] as never));
    api.listTaxRates.mockResolvedValue(fake([] as never));
    const { user } = renderWithProviders(
      <UnsavedGuardProvider>
        <ShippingTaxPage />
      </UnsavedGuardProvider>,
      { route: "/shipping?tab=rates", workspace: owner }
    );

    await user.type(await screen.findByLabelText("Area name"), "Zamalek");
    const list = screen.getByRole("navigation", { name: "Shipping & Tax: sections" });
    await user.click(within(list).getByRole("button", { name: /Taxes/ }));

    expect(await screen.findByRole("dialog", { name: "Discard changes?" })).toBeInTheDocument();
    expect(screen.getByLabelText("Area name")).toHaveValue("Zamalek");
  });
});

describe("a courier whose saved pickup location is gone from its account", () => {
  it("still opens its settings, at the account default", async () => {
    const connection = {
      status: "connected",
      connectedAt: "2026-11-01T10:00:00Z",
      lastVerifiedAt: null,
      settings: { businessLocationId: "old", packageType: "Parcel" },
      verification: {},
    };
    const carrier = {
      code: "bosta",
      name: "Bosta",
      capabilities: {},
      credentialFields: [{ key: "apiKey", label: "API key", secret: true, required: true }],
      settingFields: [{ key: "businessLocationId", label: "Pickup location", secret: false, required: false }],
      connection,
    };
    api.listCarriers.mockResolvedValue(fake({ configured: true, carriers: [carrier] }));
    api.getWeightTiers.mockResolvedValue(fake({ tiers: [], prices: [], pricingMode: "rates", defaultItemWeightGrams: null, variantsWithoutWeight: 0 }));
    api.connectCarrier
      .mockRejectedValueOnce(new ApiError("Validation failed", 422, "VALIDATION_ERROR", { error: { details: [{ field: "settings.businessLocationId", message: "gone" }] } }))
      .mockResolvedValue(
        fake({
          carrier: { ...carrier, connection: { ...connection, settings: { packageType: "Parcel", businessLocationId: null } } },
          verification: { pickupLocations: [{ id: "new", name: "New store" }] },
        })
      );
    const { user } = renderWithProviders(<CarrierConnectionsSection />, { route: "/shipping?tab=carriers", workspace: owner });

    await user.click(await screen.findByRole("button", { name: /Edit/ }));

    await waitFor(() => expect(api.connectCarrier).toHaveBeenCalledTimes(2));
    expect(api.connectCarrier.mock.calls[1][2]).toEqual({ settings: { businessLocationId: null, packageType: "Parcel" } });
    expect(await screen.findByText("New store")).toBeInTheDocument();
    expect(screen.getByText(/reset to the account default/)).toBeInTheDocument();
  });
});
