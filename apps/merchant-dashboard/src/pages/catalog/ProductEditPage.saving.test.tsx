import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Product } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { fakeBackend } from "@/test/fakeBackend";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ProductEditPage } from "./ProductEditPage";

const product = fake<Product>({
  id: "prod_1",
  name: "Linen shirt",
  slug: "linen-shirt",
  status: "active",
  productType: "physical",
  description: "Soft",
  tags: [],
  variants: [],
  media: [],
  offers: [],
  collections: [],
  customFields: [],
});

async function open() {
  api.getProduct.mockResolvedValue(product);
  api.updateProduct.mockResolvedValue(product);
  fakeBackend({});
  const view = renderWithProviders(<ProductEditPage />, { route: "/catalog/prod_1", path: "/catalog/:productId" });
  await screen.findByRole("heading", { name: /Linen shirt/ });
  return view;
}
const bar = () => screen.queryByRole("region", { name: "You have unsaved changes" });

describe("saving on the product page", () => {
  it("offers no save until something changed, then one bar that names the section", async () => {
    const { user } = await open();
    expect(bar()).not.toBeInTheDocument();
    await user.type(screen.getByRole("textbox", { name: /^Name/ }), " blue");
    expect(bar()).toHaveTextContent("Unsaved changes in Basics");
    await user.click(within(bar()!).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalledWith(expect.anything(), "prod_1", expect.objectContaining({ name: "Linen shirt blue" })));
  });

  it("puts the saved words back", async () => {
    const { user } = await open();
    const name = screen.getByRole("textbox", { name: /^Name/ });
    await user.type(name, "!");
    await user.click(within(bar()!).getByRole("button", { name: "Discard" }));
    expect(name).toHaveValue("Linen shirt");
    expect(bar()).not.toBeInTheDocument();
  });

  it("folds what most products never need, and saves it from the same bar", async () => {
    const { user } = await open();
    const row = screen.getByRole("button", { name: /^Search engine/i });
    expect(row).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: /^Custom fields/ })).toHaveAttribute("aria-expanded", "false");
    await user.click(row);
    await user.type(screen.getAllByRole("textbox", { name: /title/i })[0], "Blue");
    await user.type(screen.getByRole("textbox", { name: /^Name/ }), "!");
    // One bar at a time, in the page's order, saying another section waits.
    expect(screen.getAllByRole("region", { name: "You have unsaved changes" })).toHaveLength(1);
    expect(bar()).toHaveTextContent("Unsaved changes in Basics");
    expect(bar()).toHaveTextContent("and 1 more section");
  });

  it("keeps what is typed in another section when the page can't be read again after a save", async () => {
    const { user } = await open();
    await user.click(screen.getByRole("button", { name: /^Search engine/i }));
    const title = screen.getAllByRole("textbox", { name: /title/i })[0];
    await user.type(title, "Blue");
    await user.type(screen.getByRole("textbox", { name: /^Name/ }), "!");
    api.getProduct.mockRejectedValue(new Error("offline"));
    await user.click(within(bar()!).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalled());
    await waitFor(() => expect(api.getProduct.mock.calls.length).toBeGreaterThan(1));
    await waitFor(() => expect(within(bar()!).getByRole("button", { name: "Save" })).toBeEnabled());
    expect(title).toBeInTheDocument();
    expect(title).toHaveValue("Blue");
  });

  it("adds a video to the pictures as they are stored now, not as the page opened", async () => {
    const { user } = await open();
    const picture = { url: "https://cdn.test/new.png", path: "new.png", mimeType: "image/png", size: 1 };
    api.getProduct.mockResolvedValue({ ...product, media: [picture] });
    await user.type(screen.getByRole("textbox", { name: /paste a video link/i }), "https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await user.click(screen.getByRole("button", { name: "Add this video" }));
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalled());
    const { media } = api.updateProduct.mock.calls[0][2] as { media: Array<{ url: string }> };
    expect(media).toHaveLength(2);
    expect(media[0]).toEqual(picture);
  });
});
