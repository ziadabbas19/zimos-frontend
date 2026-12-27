import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor } from "@testing-library/react";
import type { Product, ProductMedia } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { UnsavedGuardProvider } from "@/lib/useUnsavedGuard";
import { ProductImagesSection } from "./ProductImagesSection";

/**
 * Pictures of a product already made are saved by a button. Until it is
 * pressed the merchant is told, beside the pictures, and leaving asks first.
 */

const picture = (n: number) => fake<ProductMedia>({ id: `m${n}`, url: `https://cdn.test/${n}.jpg`, path: `/${n}.jpg`, mimeType: "image/jpeg", size: 1 });
const show = () =>
  renderWithProviders(
    <UnsavedGuardProvider>
      <a href="/orders">Orders</a>
      <ProductImagesSection mode="edit" productId="p1" media={[picture(1), picture(2)]} onChanged={vi.fn()} />
    </UnsavedGuardProvider>
  );

beforeEach(() => {
  api.updateProduct.mockReset();
  api.updateProduct.mockResolvedValue(fake<Product>({ id: "p1" }));
});

describe("a product's pictures", () => {
  it("say nothing while they are as they were saved", () => {
    show();
    expect(screen.queryByRole("status")).toBeNull();
    fireEvent.click(screen.getByRole("link", { name: "Orders" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("say they are not saved, save from beside them, and ask before leaving", async () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Make it the primary image" }));
    expect(screen.getByRole("status")).toHaveTextContent("not saved yet");

    fireEvent.click(screen.getByRole("link", { name: "Orders" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });

    fireEvent.click(screen.getAllByRole("button", { name: "Save images", hidden: true })[1]);
    await waitFor(() => expect(api.updateProduct).toHaveBeenCalledWith(expect.anything(), "p1", { media: [picture(2), picture(1)] }));
  });
});
