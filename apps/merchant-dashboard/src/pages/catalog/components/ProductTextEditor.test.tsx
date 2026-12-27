import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import type { Product } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { looksLikeCode } from "../CatalogProductsPage";
import { ProductTextEditor } from "./ProductTextEditor";

const products = [
  fake<Product>({ id: "p1", name: "NR-1042", description: null, status: "active" }),
  fake<Product>({ id: "p2", name: "Oxford shirt", description: "Cotton.", status: "active" }),
];

describe("names and descriptions of the ticked products", () => {
  it("saves only the products that changed", async () => {
    api.updateProduct.mockResolvedValue(fake({}));
    const onDone = vi.fn();
    renderWithProviders(<ProductTextEditor products={products} onClose={vi.fn()} onDone={onDone} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Name of NR-1042" }), { target: { value: " Linen shirt " } });
    fireEvent.click(screen.getByRole("button", { name: "Save (1)" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(api.updateProduct.mock.calls.map((c) => c.slice(1))).toEqual([["p1", { name: "Linen shirt", description: "" }]]);
  });

  it("keeps a refused one open with its reason, the rest saved", async () => {
    api.updateProduct.mockResolvedValue(fake({}));
    const onDone = vi.fn();
    renderWithProviders(<ProductTextEditor products={products} onClose={vi.fn()} onDone={onDone} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Name of NR-1042" }), { target: { value: " " } });
    fireEvent.change(screen.getByRole("textbox", { name: "Description of Oxford shirt" }), { target: { value: "Soft cotton." } });
    fireEvent.click(screen.getByRole("button", { name: "Save (2)" }));
    expect(await screen.findByText("A product needs a name.")).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    expect(api.updateProduct.mock.calls.map((c) => c[1])).toEqual(["p2"]);
    expect(screen.getByRole("button", { name: "Save (1)" })).toBeEnabled();
  });
});

describe("a name that is only a code", () => {
  it("is told from one a shopper can read", () => {
    expect(["NR-1042", "IMG_2231", "120", "A 12"].map(looksLikeCode)).toEqual([true, true, true, true]);
    expect(["Oxford shirt", "iPhone 15", "شنطة 3 جيوب", "عطر"].map(looksLikeCode)).toEqual([false, false, false, false]);
  });
});
