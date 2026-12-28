import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { Variant } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { VariantsSection } from "./VariantsSection";

/** The order of a product's variants: moved here, shown on the store once it is saved. */

const variant = (colour: string) => fake<Variant>({ id: colour, sku: null, optionValues: { Colour: colour }, priceAmount: 100, currency: "EGP", stockOnHand: 1, status: "active" } as never);
const onChanged = vi.fn();
const show = (...colours: string[]) => renderWithProviders(<VariantsSection productId="p1" variants={colours.map(variant)} onChanged={onChanged} />);
const rows = () => screen.getAllByRole("row").slice(1);
const colours = () => rows().map((row) => ["Navy", "Pink", "Black"].find((name) => row.textContent?.includes(name)));

beforeEach(() => {
  onChanged.mockReset();
  api.request.mockReset();
  api.request.mockResolvedValue({ variantIds: [] });
});

describe("the order of a product's variants", () => {
  it("moves with the arrows, says it is not saved, and saves the whole order", async () => {
    show("Navy", "Pink", "Black");
    expect(screen.queryByRole("status")).toBeNull();
    expect(within(rows()[0]).getByRole("button", { name: "Move variant up" })).toBeDisabled();

    fireEvent.click(within(rows()[2]).getByRole("button", { name: "Move variant up" }));
    expect(colours()).toEqual(["Navy", "Black", "Pink"]);
    expect(screen.getByRole("status")).toHaveTextContent("not saved yet");

    fireEvent.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(api.request).toHaveBeenCalledWith(expect.stringContaining("/products/p1/variants/order"), { method: "PUT", body: { variantIds: ["Navy", "Black", "Pink"] } });
  });

  it("moves a dragged row to where it is dropped, and goes back on Discard", () => {
    show("Navy", "Pink", "Black");
    const dataTransfer = { setDragImage: vi.fn(), effectAllowed: "" };
    fireEvent.dragStart(within(rows()[2]).getByTitle("Drag to reorder"), { dataTransfer });
    fireEvent.dragOver(rows()[0], { dataTransfer });
    fireEvent.drop(rows()[0], { dataTransfer });
    expect(colours()).toEqual(["Black", "Navy", "Pink"]);

    fireEvent.click(screen.getByRole("button", { name: "Discard" }));
    expect(colours()).toEqual(["Navy", "Pink", "Black"]);
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("offers no order for a product with one variant", () => {
    show("Navy");
    expect(screen.queryByRole("button", { name: "Move variant up" })).toBeNull();
    expect(screen.queryByText(/opens on the first variant/)).toBeNull();
  });
});
