import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import type { CustomField, Offer, Variant } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { CustomFieldPriceInput } from "./CustomFieldPriceInput";
import { OfferForm } from "./OfferForm";

const variant = fake<Variant>({ id: "v1", status: "active", sku: "S1", options: {}, optionValues: {} });

describe("the pieces of an offer", () => {
  it("are asked for when left blank, and never taken as one", async () => {
    api.updateOffer.mockReset().mockResolvedValue(fake<Offer>({ id: "o1" }));
    const offer = fake<Offer>({ id: "o1", name: "3-pack", pricingMode: "fixed", priceAmount: "90000", isDefault: false, lines: [{ variantId: "v1", quantity: 3 }] });
    const { user } = renderWithProviders(<OfferForm productId="p1" variants={[variant]} offer={offer} onDone={vi.fn()} onCancel={vi.fn()} />);
    const quantity = screen.getByRole("spinbutton", { name: "Quantity" });
    await user.clear(quantity);
    await user.click(screen.getByRole("button", { name: "Save offer" }));
    expect(screen.getByText("Enter how many of each, 1 or more.")).toBeInTheDocument();
    expect(api.updateOffer).not.toHaveBeenCalled();
    await user.type(quantity, "4");
    await user.click(screen.getByRole("button", { name: "Save offer" }));
    await waitFor(() => expect(api.updateOffer).toHaveBeenCalledWith("ws_1", "o1", expect.objectContaining({ lines: [{ variantId: "v1", quantity: 4 }] })));
  });
});

describe("the price of an offer", () => {
  it("is always one typed here, also for an offer saved before as computed", async () => {
    api.updateOffer.mockReset().mockResolvedValue(fake<Offer>({ id: "o1" }));
    const offer = fake<Offer>({ id: "o1", name: "3-pack", pricingMode: "computed", priceAmount: null, isDefault: false, lines: [{ variantId: "v1", quantity: 3 }] });
    const { user } = renderWithProviders(<OfferForm productId="p1" variants={[variant]} offer={offer} onDone={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByText("Pricing mode")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save offer" }));
    expect(screen.getByText("An offer needs a valid price.")).toBeInTheDocument();
    expect(api.updateOffer).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText(/Bundle price/), "250");
    await user.click(screen.getByRole("button", { name: "Save offer" }));
    await waitFor(() => expect(api.updateOffer).toHaveBeenCalledWith("ws_1", "o1", expect.objectContaining({ pricingMode: "fixed", priceAmount: 25000 })));
  });
});

describe("a custom field's extra price", () => {
  it("shows the price the field has again after its change is put back", () => {
    const saved = fake<CustomField>({ key: "name", priceDeltaAmount: 2000 });
    function Field() {
      const [field, setField] = useState(saved);
      return (
        <>
          <CustomFieldPriceInput field={field} onChange={(patch) => setField((f) => ({ ...f, ...patch }))} />
          <button onClick={() => setField(saved)}>Put back</button>
        </>
      );
    }
    renderWithProviders(<Field />);
    const price = screen.getByRole("textbox");
    expect(price).toHaveValue("20");
    fireEvent.change(price, { target: { value: "35.50" } });
    expect(price).toHaveValue("35.50");
    fireEvent.click(screen.getByRole("button", { name: "Put back" }));
    expect(price).toHaveValue("20");
  });
});
