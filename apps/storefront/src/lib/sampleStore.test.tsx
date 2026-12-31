import { ApiClient, createMemoryTokenStorage } from "@store-builder/api-client";
import { describe, expect, it, vi } from "vitest";
import { productImages } from "./product";
import { readSampleStore, sampleFetch, type SampleStore } from "./sampleStore";

// A template's preview reads its own demo products wherever the page reads the store's (dashboard templateSample.ts posts them).

const WS = "11111111-2222-4333-8444-555555555555";
const posted = {
  name: "Atelier",
  origin: "https://store.example.test",
  currency: "EGP",
  collections: [{ name: "Shirts", slug: "shirts" }, { name: "Knitwear", slug: "knitwear" }],
  products: [
    { name: "Linen Shirt", slug: "linen-shirt", description: null, pictures: ["/xs/23/products/p02.png"], price: 89000, compareAt: 99000, collections: ["shirts"], options: [], variants: [] },
    {
      name: "Wool Jumper",
      slug: "wool-jumper",
      description: "Warm.",
      pictures: ["/xs/23/products/p03.png"],
      price: 120000,
      compareAt: null,
      collections: ["knitwear"],
      options: [{ name: "Size", values: ["S", "M"] }],
      variants: [{ optionValues: { Size: "S" }, price: 120000, compareAt: null }, { optionValues: { Size: "M" }, price: 125000, compareAt: null }],
    },
  ],
};
const sample = readSampleStore(posted) as SampleStore;

function client() {
  const through = vi.fn(async () => new Response(JSON.stringify({ store: { id: WS, name: "Khatab-Groub", logoUrl: "https://media.example.test/logo.png", tagline: "Taps", currency: "SAR", themeSettings: { xsLook: "23" } } }), { headers: { "Content-Type": "application/json" } }));
  return { through, api: new ApiClient({ baseUrl: "https://api.example.test/api/v1", tokenStorage: createMemoryTokenStorage(), fetch: sampleFetch(sample, through as unknown as typeof fetch) }) };
}

describe("a template's own shop", () => {
  it("is what every read of the catalogue answers, without asking the store for its own", async () => {
    const { api, through } = client();
    const { products } = await api.listStorefrontProducts(WS, { limit: 10 });
    expect(products.map((p) => p.name)).toEqual(["Linen Shirt", "Wool Jumper"]);
    expect(products[0].variants[0]).toMatchObject({ priceAmount: "89000", compareAtAmount: "99000", inStock: true });
    expect(productImages(products[0])).toEqual(["https://store.example.test/xs/23/products/p02.png"]);
    const groups = await api.listStorefrontCollections(WS);
    expect(groups.map((g) => g.slug)).toEqual(["shirts", "knitwear"]);
    expect((await api.listStorefrontProducts(WS, { collectionId: groups[1].id })).products.map((p) => p.slug)).toEqual(["wool-jumper"]);
    expect(await api.searchStorefrontProducts(WS, { collection: "shirts", limit: 1 })).toMatchObject({ total: 1, hasMore: false, collection: { name: "Shirts" } });
    expect(await api.searchStorefrontProducts(WS, { limit: 1 })).toMatchObject({ total: 2, hasMore: true });
    expect((await api.searchStorefrontProducts(WS, { collection: "kitchen-taps" })).products).toEqual([]);
    expect((await api.getStorefrontProduct(WS, "wool-jumper")).variants).toHaveLength(2);
    await expect(api.getStorefrontProduct(WS, "kitchen-tap")).rejects.toMatchObject({ status: 404 });
    expect(through).not.toHaveBeenCalled();
  });

  it("goes by the template's name and not the merchant's, in the look the store was drawn in", async () => {
    const { api } = client();
    expect(await api.getStorefrontMeta(WS)).toMatchObject({ id: WS, name: "Atelier", logoUrl: null, tagline: null, currency: "EGP", themeSettings: { xsLook: "23" } });
  });

  it("leaves everything that is not the catalogue to the API", async () => {
    const { api, through } = client();
    await api.getOrCreateCart(WS).catch(() => undefined);
    expect(through).toHaveBeenCalled();
  });
});

describe("a posted sample", () => {
  it("takes pictures from this storefront's own files only", () => {
    const read = readSampleStore({ ...posted, products: [{ ...posted.products[0], pictures: ["https://evil.example/x.png", "/xs/../secret", "//evil.example/x.png", "/xs/23/products/p02.png"] }] });
    expect(read?.products[0].pictures).toEqual(["/xs/23/products/p02.png"]);
  });

  it("drops a product it can't read, and is nothing without products or a name", () => {
    expect(readSampleStore({ ...posted, products: [{ name: "No price", slug: "x" }, posted.products[0]] })?.products).toHaveLength(1);
    expect(readSampleStore({ ...posted, products: [] })).toBeNull();
    expect(readSampleStore({ ...posted, name: " " })).toBeNull();
    expect(readSampleStore({ ...posted, origin: "javascript:alert(1)" })).toBeNull();
    expect(readSampleStore("sample")).toBeNull();
  });
});
