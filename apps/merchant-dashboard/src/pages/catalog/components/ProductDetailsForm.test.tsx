import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Link } from "react-router-dom";
import type { Product } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { UnsavedGuardProvider } from "@/lib/useUnsavedGuard";
import { ProductDetailsForm } from "./ProductDetailsForm";
import { VariantForm } from "./VariantForm";

const ASK = "Enter how many you have. 0 shows it as sold out.";

/** A product nobody can see must never come as a surprise. */
const draft = fake<Product>({ id: "p1", name: "Shirt", description: "Cotton", status: "draft", productType: "physical", tags: [], media: [] });

describe("the opening stock of a new product", () => {
  it("is asked for, and a 0 has to be typed", async () => {
    renderWithProviders(<ProductDetailsForm mode="create" />);
    const stock = screen.getByRole("spinbutton", { name: /Initial stock/ });
    expect(stock).toHaveValue(null);
    await userEvent.click(screen.getByRole("button", { name: "Create product" }));
    expect(screen.getByText(ASK)).toBeInTheDocument();
    await userEvent.type(stock, "0");
    await userEvent.click(screen.getByRole("button", { name: "Create product" }));
    expect(screen.queryByText(ASK)).toBeNull();
  });

  it("may stay blank when the product sells past its stock", async () => {
    renderWithProviders(<ProductDetailsForm mode="create" />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Allow overselling/ }));
    await userEvent.click(screen.getByRole("button", { name: "Create product" }));
    expect(screen.getByText("Enter a product name.")).toBeInTheDocument();
    expect(screen.queryByText(ASK)).toBeNull();
  });
});

describe("the opening stock of a new size", () => {
  it("is asked for too, and sent as typed", async () => {
    api.createVariant.mockReset().mockResolvedValue(fake({ id: "v1" }));
    renderWithProviders(<VariantForm productId="p1" onDone={vi.fn()} onCancel={vi.fn()} />);
    await userEvent.type(screen.getByRole("textbox", { name: /^Price/ }), "350");
    const save = screen.getByRole("button", { name: "Add variant" });
    await userEvent.click(save);
    expect(screen.getByText(ASK)).toBeInTheDocument();
    expect(api.createVariant).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole("spinbutton", { name: /Initial stock/ }), "12");
    await userEvent.click(save);
    await waitFor(() => expect(api.createVariant).toHaveBeenCalledWith("ws_1", "p1", expect.objectContaining({ stockOnHand: 12 })));
  });
});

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

describe("leaving a product that is not created yet", () => {
  it("asks once something was typed", async () => {
    renderWithProviders(
      <UnsavedGuardProvider>
        <Link to="/orders">Orders</Link>
        <ProductDetailsForm mode="create" />
      </UnsavedGuardProvider>,
      { route: "/catalog/new" }
    );
    await userEvent.type(screen.getByRole("textbox", { name: /^Name/ }), "Shirt");
    await userEvent.click(screen.getByRole("link", { name: "Orders" }));
    await userEvent.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("textbox", { name: /^Name/ })).toHaveValue("Shirt");
  });
});
