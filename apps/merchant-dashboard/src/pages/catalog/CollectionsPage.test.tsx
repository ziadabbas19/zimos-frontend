import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { CollectionSummary, Product, Workspace } from "@store-builder/api-client";
import { api, fake, workspaceMock } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { CollectionsPage } from "./CollectionsPage";

const collection = (id: string, name: string, parentId: string | null, position: number, productCount = 0) =>
  fake<CollectionSummary>({ id, name, slug: id, parentId, position, imageUrl: null, productCount, description: null });

const tree = [
  collection("men", "Men", null, 0, 3),
  collection("shirts", "Shirts", "men", 0, 2),
  collection("women", "Women", null, 1, 1),
];

describe("CollectionsPage", () => {
  it("shows the tree, nested and in order, with product counts", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue(tree);
    renderWithProviders(<CollectionsPage />);

    const rows = await screen.findAllByRole("listitem");
    expect(rows.map((row) => within(row).getAllByText(/^(Men|Shirts|Women)$/)[0].textContent)).toEqual([
      "Men",
      "Shirts",
      "Women",
    ]);
    expect(screen.getByText("3 products", { exact: false })).toBeInTheDocument();
  });

  it("moves, indents and outdents with buttons, saving only what changed", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue(tree);
    api.reorderCollections.mockResolvedValue({ changed: 1 });
    const { user } = renderWithProviders(<CollectionsPage />);

    await screen.findByText("Women");
    expect(screen.getByRole("button", { name: "Move Men up" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Put Women inside the collection above" }));
    await waitFor(() =>
      expect(api.reorderCollections).toHaveBeenCalledWith("ws_1", [{ id: "women", parentId: "men", position: 1 }])
    );

    await user.click(screen.getByRole("button", { name: "Move Shirts out one level" }));
    await waitFor(() => expect(api.reorderCollections).toHaveBeenCalledTimes(2));
    expect(api.reorderCollections.mock.calls[1][1]).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: "shirts", parentId: null })])
    );
  });

  it("folds the empty ones away, and a move keeps their place", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue([collection("furniture", "Furniture", null, 0), collection("sets", "Sets", null, 1, 4), collection("food", "Food", null, 2), collection("robes", "Robes", null, 3, 2)]);
    api.reorderCollections.mockResolvedValue({ changed: 1 });
    const { user } = renderWithProviders(<CollectionsPage />);

    await screen.findByText("Sets");
    expect(screen.queryByText("Furniture")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Move Robes up" }));
    await waitFor(() => expect(api.reorderCollections).toHaveBeenCalled());
    // Food stays under Sets, Furniture stays first.
    expect(api.reorderCollections.mock.calls[0][1]).toEqual([
      { id: "robes", parentId: null, position: 1 },
      { id: "sets", parentId: null, position: 2 },
      { id: "food", parentId: null, position: 3 },
    ]);
    await user.click(screen.getByRole("button", { name: "Show 2 empty collections" }));
    expect(screen.getByText("Furniture")).toBeInTheDocument();
  });

  it("puts the tree back when the server refuses a move", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue(tree);
    api.reorderCollections.mockRejectedValue(new Error("Collections can be nested at most 3 levels deep"));
    const { user } = renderWithProviders(<CollectionsPage />);

    await screen.findByText("Women");
    await user.click(screen.getByRole("button", { name: "Move Women up" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    const names = screen.getAllByRole("listitem").map((row) => row.textContent);
    expect(names[0]).toContain("Men");
  });

  it("deletes the empty collections together, once asked, and leaves one that holds another", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue([tree[0], tree[1], collection("women", "Women", null, 1), collection("kids", "Kids", null, 2), collection("toys", "Toys", "kids", 0)]);
    api.deleteCollection.mockResolvedValue(undefined as never);
    const { user } = renderWithProviders(<CollectionsPage />);

    await user.click(await screen.findByRole("button", { name: "Delete empty ones (2)" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Women");
    expect(dialog).toHaveTextContent("Toys");
    expect(dialog).not.toHaveTextContent("Kids");
    expect(api.deleteCollection).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: /delete/i }));
    await waitFor(() => expect(api.deleteCollection.mock.calls.map((c) => c[1])).toEqual(["women", "toys"]));
  });

  it("chooses the products of a collection from here, sending only what changed", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    const product = (id: string, name: string) => fake<Product>({ id, name, slug: id, status: "active" });
    api.listCollections.mockResolvedValue(tree);
    api.getCollection.mockResolvedValue(fake({ ...tree[0], products: [product("p1", "Linen shirt")] }));
    api.listProducts.mockResolvedValue(fake({ products: [product("p1", "Linen shirt"), product("p2", "Oxford shirt")] }));
    const sent: unknown[] = [];
    api.request.mockImplementation((async (_path: string, init: { body?: unknown } = {}) => {
      if (init.body) sent.push(init.body);
      return { updated: 1, failed: [] };
    }) as never);
    const { user } = renderWithProviders(<CollectionsPage />);

    await user.click(await screen.findByRole("button", { name: "Order the products in Men" }));
    await user.click(await screen.findByRole("button", { name: "Choose products" }));
    expect(await screen.findByRole("checkbox", { name: "Linen shirt" })).toBeChecked();
    await user.click(screen.getByRole("checkbox", { name: "Oxford shirt" }));
    await user.click(screen.getByRole("checkbox", { name: "Linen shirt" }));
    await user.click(screen.getByRole("button", { name: "Save products" }));
    await waitFor(() => expect(sent).toHaveLength(2));
    expect(JSON.stringify(sent)).toContain("p2");
    expect(JSON.stringify(sent)).toContain("p1");
  });

  it("orders the products inside a collection", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", role: "owner" });
    api.listCollections.mockResolvedValue(tree);
    api.getCollection.mockResolvedValue(
      fake({
        ...tree[0],
        products: [
          { id: "p1", name: "Linen shirt", slug: "linen", status: "active" },
          { id: "p2", name: "Oxford shirt", slug: "oxford", status: "active" },
        ],
      })
    );
    api.reorderCollectionProducts.mockResolvedValue({ productIds: ["p2", "p1"] });
    const { user } = renderWithProviders(<CollectionsPage />);

    await user.click(await screen.findByRole("button", { name: "Order the products in Men" }));
    await user.click(await screen.findByRole("button", { name: "Move Oxford shirt up" }));
    await user.click(screen.getByRole("button", { name: "Save order" }));
    await waitFor(() => expect(api.reorderCollectionProducts).toHaveBeenCalledWith("ws_1", "men", ["p2", "p1"]));
  });
});
