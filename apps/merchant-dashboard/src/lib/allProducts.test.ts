import { afterEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@store-builder/api-client";
import { listAllProducts } from "./allProducts";
import { apiClient } from "./apiClient";

const page = (from: number, count: number, nextCursor: string | null) => ({
  products: Array.from({ length: count }, (_, i) => ({ id: `p${from + i}` }) as Product),
  nextCursor,
});

describe("the products a list chooses from", () => {
  afterEach(() => vi.restoreAllMocks());

  it("are every page of them, asked for with the same filters", async () => {
    const asked = vi.spyOn(apiClient, "listProducts").mockResolvedValueOnce(page(0, 200, "next")).mockResolvedValueOnce(page(200, 30, null));
    const { products, nextCursor } = await listAllProducts("w1", { status: "active" });
    expect(products).toHaveLength(230);
    expect(nextCursor).toBeNull();
    expect(asked.mock.calls).toEqual([
      ["w1", { status: "active", limit: 200, cursor: undefined }],
      ["w1", { status: "active", limit: 200, cursor: "next" }],
    ]);
  });

  it("stop at two thousand, and say there are more", async () => {
    vi.spyOn(apiClient, "listProducts").mockImplementation(async () => page(0, 200, "more"));
    const { products, nextCursor } = await listAllProducts("w1");
    expect(products).toHaveLength(2000);
    expect(nextCursor).toBe("more");
  });
});
