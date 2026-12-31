import { describe, expect, it } from "vitest";
import { sampleOfCatalog, sampleStoreOf } from "./templateSample";
import { XS_CATALOGS } from "./xsCatalog";

// A template's preview opens on the products it was drawn for, under its own name (storefront lib/sampleStore.ts).

const template = (name: string, tags = ["xs"]) => ({ name, tags, rtl: name.endsWith("عربي") });

describe("a template's own shop, for its preview", () => {
  it("has the template's products, groups and name", () => {
    const sample = sampleStoreOf(template("Atelier"), { themeSettings: { xsLook: "23" } })!;
    expect(sample.name).toBe("Atelier");
    expect(sample.collections.map((group) => group.slug)).toContain("shirts");
    expect(sample.products).toHaveLength(XS_CATALOGS["23"].products.length);
    expect(sample.products[0]).toMatchObject({ name: "Navy Everyday Tee", price: 45000, pictures: ["/xs/23/products/p01.png"], collections: ["tees"] });
  });

  it("speaks Arabic for the Arabic copy", () => {
    const sample = sampleStoreOf(template("Atelier عربي"), { themeSettings: { xsLook: "23" } })!;
    expect(sample.name).toBe("Atelier");
    expect(sample.products[0].name).toBe("تيشيرت كحلي يومي");
  });

  it("goes by the gallery's name where the console has only a number", () => {
    expect(sampleStoreOf(template("XS 05"), { themeSettings: { xsLook: "05" } })?.name).toBe("Gentleman");
  });

  it("is a merchant's own store's catalogue where the template names one", () => {
    expect(sampleStoreOf(template("Khatab"), { xsCatalog: "26", themeSettings: { xsLook: "13" } })?.products[0].pictures[0]).toMatch(/^\/xs\/26\//);
  });

  it("is none for a template that comes with no products: its preview shows the merchant's", () => {
    expect(sampleStoreOf(template("Perfume", []), { primaryColor: "#112233" })).toBeNull();
  });

  it("gives every product an address of its own, and each choice its price", () => {
    for (const catalog of Object.values(XS_CATALOGS)) {
      const slugs = sampleOfCatalog(catalog, "Shop", false).products.map((product) => product.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
    const chosen = Object.values(XS_CATALOGS).find((catalog) => catalog.products.some((product) => product.variants?.length));
    if (!chosen) return;
    const product = sampleOfCatalog(chosen, "Shop", true).products.find((p) => p.variants.length > 0)!;
    for (const variant of product.variants) for (const option of product.options) expect(option.values).toContain(variant.optionValues[option.name]);
  });
});
