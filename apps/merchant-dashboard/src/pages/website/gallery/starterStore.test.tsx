import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { BUSINESS_TYPES, type BusinessType, type WebsiteTemplateSummary, type Workspace } from "@store-builder/api-client";
import { api, fake, type ListedWorkspace } from "@/test/mocks";
import { buildXsTemplates } from "../templates/xs/xsTemplates";
import { starterProducts } from "./starterProducts";
import { startStore, starterFor, starterHome, starterLook, starterTemplate } from "./starterStore";

const console_ = buildXsTemplates();
const listed = console_.map((t) => fake<WebsiteTemplateSummary>({ id: t.key, name: t.name, tags: t.tags, templateVersionId: `v_${t.key}`, rtl: t.rtl }));
const builtOf = (trade: BusinessType | null, language: "en" | "ar") => {
  const summary = starterTemplate(listed, starterFor(trade), language)!;
  return console_.find((t) => t.key === summary.id)!;
};
const homeOf = (trade: BusinessType | null, language: "en" | "ar") =>
  starterHome(builtOf(trade, language).version.pages.find((p) => p.path === "/")!.builderData, starterFor(trade), language);
const typesOf = (tree: unknown) => [...JSON.stringify(tree).matchAll(/"type":"(xs_\w+)"/g)].map((m) => m[1]);

/** Every text in a tree, without the names of its settings or of its pictures. */
const wordsOf = (value: unknown): string[] => (typeof value === "string" ? (value.startsWith("/xs/") ? [] : [value]) : value && typeof value === "object" ? Object.values(value).flatMap(wordsOf) : []);

// Nobody has read these pages when they go live.
const PROMISES = /\bfree\b|مجان|discount|خصم|%|٪|\boff\b(?!-white)|return|استرجاع|استبدال|warranty|ضمان|cairo|القاهرة|الجيزة|organic|عضوي|24\/7|على مدار|same day|اليوم نفسه|\bCOD\b|عند الاستلام/i;

describe("the first site of a new store", () => {
  it.each([null, ...BUSINESS_TYPES].flatMap((trade) => (["en", "ar"] as const).map((language) => [trade, language] as const)))(
    "%s in %s: a template is there for it, with every band it asks for and no promise in the merchant's name",
    (trade, language) => {
      const home = homeOf(trade, language);
      expect(typesOf(home)).toHaveLength(starterFor(trade).bands.length);
      expect(typesOf(home)).toContain(trade === "home" ? "xs_showcase" : "xs_products");
      const look = starterLook({}, builtOf(trade, language).version.globalStyles, language);
      for (const said of wordsOf([home, look.header, look.footer])) expect(said).not.toMatch(PROMISES);
    }
  );

  it("shows the store's own name, and links only to pages it has", () => {
    const look = starterLook({ taxNote: "kept" }, builtOf("fashion", "ar").version.globalStyles, "ar") as { xsLook: string; taxNote: string; header: { logo: unknown }; footer: { logo: unknown } };
    expect(look).toMatchObject({ xsLook: "01", taxNote: "kept", header: { logo: { template: false }, announcement: { enabled: false } }, footer: { logo: { template: false }, text: "" } });
    const links = [...JSON.stringify([look.header, look.footer]).matchAll(/"href":"([^"]*)"/g)].map((m) => m[1]);
    expect(new Set(links)).toEqual(new Set(["/", "/products", "/track", "/cart"]));
  });
});

describe("the sample products of a trade", () => {
  it.each(BUSINESS_TYPES)("%s: enough to fill its page, in both languages, with no price it came down from and no promise", (trade) => {
    const { products, collections } = starterProducts(trade);
    expect(products.length).toBeGreaterThanOrEqual(4);
    expect(products.length).toBeLessThanOrEqual(12);
    expect(new Set(products.map((p) => p.image)).size).toBe(products.length);
    for (const product of products) {
      expect(product).toMatchObject({ nameAr: expect.stringMatching(/[\u0600-\u06ff]/), descriptionAr: expect.stringMatching(/[\u0600-\u06ff]/) });
      expect(product).not.toHaveProperty("compareAt");
      expect(product).not.toHaveProperty("variants");
      for (const said of wordsOf([product.name, product.nameAr, product.description, product.descriptionAr])) expect(said).not.toMatch(PROMISES);
      expect(fs.existsSync(path.resolve(__dirname, "../../../../../storefront/public", `.${product.image}`))).toBe(true);
    }
    // A category is there for what is in it, and never says what a new store can't know.
    for (const { slug } of collections) {
      expect(products.some((p) => p.collections.includes(slug))).toBe(true);
      expect(slug).not.toMatch(/best|deal|sale|trend/);
    }
  });

  it("are of that trade and no other, and a mix when it is not known", () => {
    const pictures = (trade: BusinessType | null) => starterProducts(trade).products.map((p) => p.image);
    expect(pictures("sports").every((image) => image.startsWith("/xs/08/"))).toBe(true);
    expect(pictures("kids")).toHaveLength(4);
    // Taken from several stores, whose own categories say nothing about this one.
    for (const trade of ["beauty", "accessories", "kids", "other"] as const) expect(starterProducts(trade).collections).toEqual([]);
    expect(starterProducts("services").products.every((p) => p.productType === "service")).toBe(true);
    expect(starterProducts(null)).toBe(starterProducts("other"));
  });
});

describe("startStore", () => {
  const workspace = fake<Workspace>({ id: "ws_new", name: "Nile Shop", defaultLocale: "ar-EG" });

  beforeEach(() => {
    const built = builtOf("electronics", "ar");
    api.listWebsiteTemplates.mockResolvedValue(listed);
    api.getWebsiteTemplate.mockResolvedValue(fake({ globalStyles: built.version.globalStyles }));
    api.createWebsite.mockResolvedValue(
      fake({ website: { id: "site_1" }, pages: built.version.pages.map((p, i) => ({ id: `page_${i}`, path: p.path, draftData: p.builderData })) })
    );
    api.updateWebsitePage.mockResolvedValue(fake({}));
    api.deletePage.mockResolvedValue(undefined);
    api.listWorkspaces.mockResolvedValue([fake<ListedWorkspace>({ id: "ws_new", themeSettings: {} })]);
    api.updateWorkspace.mockResolvedValue(fake<Workspace>({ id: "ws_new" }));
    api.publishWebsite.mockResolvedValue(fake({}));
    api.listCollections.mockResolvedValue([]);
    api.createCollection.mockResolvedValue(fake({ id: "c_1", slug: "c" }));
    api.listProducts.mockResolvedValue(fake({ products: [], nextCursor: null }));
    api.createProduct.mockResolvedValue(fake({ product: { id: "p_1" } }));
    api.createVariant.mockResolvedValue(fake({}));
    api.addProductToCollection.mockResolvedValue(fake({}));
  });

  it("publishes the trade's template in the store's language, with its sample products already on it", async () => {
    await startStore(workspace, "electronics", { publish: true });
    expect(api.createWebsite).toHaveBeenCalledWith("ws_new", { name: "Nile Shop", templateVersionId: "v_xs-15-ar" });
    // The contact page, with its sample address, goes before anything is live.
    expect(api.deletePage).toHaveBeenCalledWith("ws_new", "site_1", "page_1");
    expect(api.publishWebsite).toHaveBeenCalledWith("ws_new", "site_1");
    expect(api.publishWebsite.mock.invocationCallOrder[0]).toBeGreaterThan(api.updateWorkspace.mock.invocationCallOrder[0]);
    expect(api.createProduct).toHaveBeenCalledTimes(starterProducts("electronics").products.length);
    for (const [, product] of api.createProduct.mock.calls) expect(product).toMatchObject({ status: "active", pageSettings: { sample: true } });
    expect(Math.max(...api.createProduct.mock.invocationCallOrder)).toBeLessThan(api.publishWebsite.mock.invocationCallOrder[0]);
  });

  it("still opens the store when its products could not be made", async () => {
    api.createProduct.mockRejectedValue(new Error("offline"));
    await startStore(workspace, "electronics", { publish: true });
    expect(api.publishWebsite).toHaveBeenCalled();
  });

  it("leaves the site waiting when the store may not publish yet", async () => {
    await startStore(workspace, "electronics", { publish: false });
    expect(api.updateWorkspace).toHaveBeenCalled();
    expect(api.publishWebsite).not.toHaveBeenCalled();
  });

  it("publishes nothing when the page could not be cleaned first", async () => {
    api.updateWebsitePage.mockRejectedValue(new Error("offline"));
    await expect(startStore(workspace, "electronics", { publish: true })).rejects.toThrow("offline");
    expect(api.publishWebsite).not.toHaveBeenCalled();
  });
});
