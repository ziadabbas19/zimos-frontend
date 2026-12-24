import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Product } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ProductDetailsForm } from "./ProductDetailsForm";

/** A product nobody can see must never come as a surprise. */
const draft = fake<Product>({ id: "p1", name: "Shirt", description: "Cotton", status: "draft", productType: "physical", tags: [], media: [] });

describe("whether shoppers see the product", () => {
  beforeEach(() => {
    api.updateProduct.mockReset().mockResolvedValue(draft);
  });

  it("puts a new product on sale unless told otherwise, and says so", async () => {
    renderWithProviders(<ProductDetailsForm mode="create" />);
    const status = screen.getByRole("combobox", { name: /Status/ });
    expect(status).toHaveValue("active");
    expect(screen.getByText("Shoppers see it in your store.")).toBeInTheDocument();
    await userEvent.selectOptions(status, "draft");
    expect(screen.getByText("Only you see it. Choose Active to sell it.")).toBeInTheDocument();
  });

  it("says a saved draft is hidden, and shows it in the store in one press", async () => {
    const onSaved = vi.fn();
    renderWithProviders(<ProductDetailsForm mode="edit" product={draft} onSaved={onSaved} />);
    expect(screen.getByText("This product is a draft: shoppers cannot see it.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show it in the store" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(api.updateProduct).toHaveBeenCalledWith("ws_1", "p1", { status: "active" });
    expect(screen.getByRole("combobox", { name: /Status/ })).toHaveValue("active");
  });

  it("says nothing on a product already on sale", () => {
    renderWithProviders(<ProductDetailsForm mode="edit" product={{ ...draft, status: "active" }} />);
    expect(screen.queryByRole("button", { name: "Show it in the store" })).toBeNull();
  });
});
