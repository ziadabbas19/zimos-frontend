import { describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { CatalogProduct } from "@store-builder/api-client";
import { api, fake } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { SampleBadge, SampleProductCard, SampleProductsNotice } from "./SampleProducts";

const sample = fake<CatalogProduct>({ id: "p_1", name: "Face Serum", pageSettings: { sample: true, skip_cart: true } });
const own = fake<CatalogProduct>({ id: "p_2", name: "My serum", pageSettings: {} });

describe("the samples a store opened with", () => {
  it("say nothing in a store that has none", () => {
    renderWithProviders(
      <>
        <SampleProductsNotice products={[own]} onRemoved={vi.fn()} />
        <SampleBadge product={own} />
        <SampleProductCard product={own} onChanged={vi.fn()} />
      </>
    );
    expect(screen.queryByText(/sample/i)).not.toBeInTheDocument();
  });

  it("go in one press, asked about first", async () => {
    api.request.mockResolvedValue({ deleted: 8, kept: 0, collections: 2 } as never);
    const onRemoved = vi.fn();
    const { user } = renderWithProviders(<SampleProductsNotice products={[own, sample]} onRemoved={onRemoved} />);
    await user.click(screen.getByRole("button", { name: "Delete the samples" }));
    expect(api.request).not.toHaveBeenCalled();
    await user.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete the samples" }));
    await waitFor(() => expect(onRemoved).toHaveBeenCalled());
    expect(api.request).toHaveBeenCalledWith(expect.stringMatching(/\/catalog\/products\/samples$/), { method: "DELETE" });
    expect(await screen.findByText("The samples are deleted")).toBeInTheDocument();
  });

  it("go on sale from their own page, keeping the page's other settings", async () => {
    api.request.mockResolvedValue({ product: own } as never);
    const onChanged = vi.fn();
    const { user } = renderWithProviders(<SampleProductCard product={sample} onChanged={onChanged} />);
    await user.click(screen.getByRole("button", { name: "Start selling it" }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(api.request).toHaveBeenCalledWith(expect.stringMatching(/\/products\/p_1$/), expect.objectContaining({ body: { pageSettings: { sample: false, skip_cart: true } } }));
  });
});
