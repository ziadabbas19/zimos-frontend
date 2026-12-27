// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { hasMainHeading, pageTitle, seoText, storePageMetadata } from "./publishedPage";

vi.mock("./serverApiClient", () => ({ createServerStorefrontApiClient: vi.fn() }));
const store = { name: "Nare", themeSettings: {} };
vi.mock("./storeMeta", () => ({ isStoreUnavailable: () => false, getStoreMeta: async (id: string) => (id === "none" ? null : store) }));
vi.mock("./storeLocale", () => ({ getStoreLocale: async () => "en" }));

const page = (...elements: { type: string; props?: Record<string, unknown> }[]) =>
  ({ sections: [{ id: "s", rows: [{ id: "r", columns: [{ id: "c", span: 12, elements: elements.map((e, i) => ({ id: `e${i}`, props: {}, ...e })) }] }] }] }) as unknown as Parameters<typeof hasMainHeading>[0];

describe("a page's title", () => {
  it("is the merchant's own words, or the page's name inside the store's template", () => {
    expect(pageTitle(seoText({ title: " Nightwear | Nare " }, "title"), "Home")).toEqual({ absolute: "Nightwear | Nare" });
    expect(pageTitle(seoText({ title: "  " }, "title"), "About us")).toBe("About us");
    expect(pageTitle(seoText(null, "title"), "About us")).toBe("About us");
  });
});

describe("the cart's and the checkout's title", () => {
  it("names the page, and shares under that name", async () => {
    expect(await storePageMetadata("s", "cart")).toMatchObject({ title: "Your cart", openGraph: { title: "Your cart", siteName: "Nare" } });
    expect((await storePageMetadata("s", "checkout")).title).toBe("Checkout");
    expect(await storePageMetadata("none", "cart")).toEqual({});
  });
});

describe("a page's main heading", () => {
  it("is found where the page writes one", () => {
    expect(hasMainHeading(page({ type: "xs_slider" }, { type: "heading", props: { level: 1, text: "Hi" } }))).toBe(true);
    expect(hasMainHeading(page({ type: "xs_hero", props: { heading: "Hi" } }))).toBe(true);
    expect(hasMainHeading(page({ type: "shader_hero", props: { title: "Hi" } }))).toBe(true);
  });

  it("is missing from a page of sliders, plain headings and HTML code", () => {
    expect(hasMainHeading(page({ type: "xs_slider" }, { type: "heading", props: { level: 2, text: "Hi" } }, { type: "xs_hero" }))).toBe(false);
    expect(hasMainHeading(null)).toBe(false);
  });
});
