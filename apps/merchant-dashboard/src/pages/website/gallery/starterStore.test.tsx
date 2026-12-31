import { beforeEach, describe, expect, it } from "vitest";
import { waitFor } from "@testing-library/react";
import { BUSINESS_TYPES, type BusinessType, type WebsiteTemplateSummary, type Workspace } from "@store-builder/api-client";
import { api, fake, type ListedWorkspace } from "@/test/mocks";
import { buildXsTemplates } from "../templates/xs/xsTemplates";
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

/** Every text in a tree, without the names of its settings. */
const wordsOf = (value: unknown): string[] => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(wordsOf) : []);

// Nobody has read these pages when they go live.
const PROMISES = /free|مجان|discount|خصم|%|٪|off\b|return|استرجاع|استبدال|warranty|ضمان|cairo|القاهرة|الجيزة|organic|عضوي|24\/7|على مدار|same day|اليوم نفسه|\bCOD\b|عند الاستلام/i;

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

  it("publishes the trade's template in the store's language, and brings its products as drafts", async () => {
    await startStore(workspace, "electronics", { publish: true });
    expect(api.createWebsite).toHaveBeenCalledWith("ws_new", { name: "Nile Shop", templateVersionId: "v_xs-15-ar" });
    // The contact page, with its sample address, goes before anything is live.
    expect(api.deletePage).toHaveBeenCalledWith("ws_new", "site_1", "page_1");
    expect(api.publishWebsite).toHaveBeenCalledWith("ws_new", "site_1");
    expect(api.publishWebsite.mock.invocationCallOrder[0]).toBeGreaterThan(api.updateWorkspace.mock.invocationCallOrder[0]);
    await waitFor(() => expect(api.createProduct).toHaveBeenCalled());
    for (const [, product] of api.createProduct.mock.calls) expect(product).toMatchObject({ status: "draft" });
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
