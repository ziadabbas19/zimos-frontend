import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { ProductBulkEditDialog } from "./ProductBulkEditDialog";

describe("ProductBulkEditDialog", () => {
  it("shows the progress bar while the edit is applied, for any number of products", async () => {
    api.listCollections.mockResolvedValue([]);
    let finish: (value: unknown) => void = () => undefined;
    api.request.mockReturnValue(new Promise((resolve) => (finish = resolve)) as never);
    const onDone = vi.fn();
    renderWithProviders(<ProductBulkEditDialog productIds={["p1", "p2"]} onClose={vi.fn()} onDone={onDone} />);

    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "draft" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply to 2 products" }));
    expect(await screen.findByText("Updating 2 products…")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(api.request).toHaveBeenCalledWith(
      "/workspaces/ws_1/catalog/products/bulk",
      expect.objectContaining({ body: { productIds: ["p1", "p2"], changes: { status: "draft" } } })
    );

    await act(async () => finish({ updated: 2, variantsRepriced: 0 }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("sends more than 200 in turns, and after a stop only the ones left", async () => {
    api.listCollections.mockResolvedValue([]);
    const sent: string[][] = [];
    let fail = true;
    api.request.mockImplementation((async (_path: string, init: { body: { productIds: string[] } }) => {
      if (sent.length === 1 && fail) throw new Error("offline");
      sent.push(init.body.productIds);
      return { updated: init.body.productIds.length, variantsRepriced: 0 };
    }) as never);
    const ids = Array.from({ length: 250 }, (_, i) => `p${i}`);
    const onDone = vi.fn();
    renderWithProviders(<ProductBulkEditDialog productIds={ids} onClose={vi.fn()} onDone={onDone} />);
    fireEvent.change(screen.getByLabelText("Price", { selector: "select" }), { target: { value: "increase_percent" } });
    fireEvent.change(screen.getByLabelText("Price", { selector: "input" }), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply to 250 products" }));
    expect(await screen.findByText(/200 products were updated, then it stopped\. Apply again for the other 50\./)).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();

    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Apply to 50 products" }));
    await waitFor(() => expect(onDone).toHaveBeenCalledTimes(1));
    // No product twice: a price raised again would be raised over the raise.
    expect(sent.flat()).toEqual(ids);
  });

  it("refuses a decrease that would make the products free", () => {
    api.listCollections.mockResolvedValue([]);
    api.request.mockReset();
    renderWithProviders(<ProductBulkEditDialog productIds={["p1"]} onClose={vi.fn()} onDone={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Price", { selector: "select" }), { target: { value: "decrease_percent" } });
    fireEvent.change(screen.getByLabelText("Price", { selector: "input" }), { target: { value: "100" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply to 1 product" }));
    expect(screen.getByText(/less than 100%/)).toBeInTheDocument();
    expect(api.request).not.toHaveBeenCalled();
  });
});
