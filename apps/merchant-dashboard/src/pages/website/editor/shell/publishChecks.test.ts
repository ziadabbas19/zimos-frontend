import { describe, expect, it } from "vitest";
import type { CollectionSummary, WebsitePage } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { readStoreLook } from "../storeLook";
import { publishWarnings } from "./publishChecks";

const page = (props: Record<string, unknown>, over: { settings?: Record<string, unknown> } = {}) =>
  fake<WebsitePage>({
    id: "p1",
    title: "Home",
    path: "/",
    draftData: { version: 1, sections: [{ id: "s", settings: over.settings, rows: [{ id: "r", columns: [{ id: "c", elements: [{ id: "e", type: "xs_products", props }] }] }] }] },
  });
const about = fake<WebsitePage>({ id: "p2", title: "About", path: "/about", draftData: { version: 1, sections: [] } });
const collections = [
  fake<CollectionSummary>({ id: "c1", slug: "women", name: "Women", parentId: null, productCount: 0 }),
  fake<CollectionSummary>({ id: "c2", slug: "dresses", name: "Dresses", parentId: "c1", productCount: 3 }),
  fake<CollectionSummary>({ id: "c3", slug: "new", name: "New", parentId: null, productCount: 0 }),
];
const kinds = (props: Record<string, unknown>, over = {}) =>
  publishWarnings({ pages: [page(props, over), about], look: null, collections, offers: null }).map((w) => [w.kind, ...w.details]);

describe("the check before publishing", () => {
  it("finds the links that lead nowhere, and leaves the ones that lead somewhere", () => {
    expect(kinds({ href: "/All product", items: [{ buttonHref: "/about" }, { href: "/products/bag" }, { href: "/" }, { href: "https://example.com/x" }, { href: "#offers" }] })).toEqual([["broken-link", "/All product"]]);
    expect(kinds({ href: "https://wa.me/", altHref: "https://wa.me/201012345678" })).toEqual([["whatsapp", "https://wa.me/"]]);
  });

  it("knows an empty collection from one whose products are in the collections inside it", () => {
    expect(kinds({ collection: "women", href: "/?collection=c2#products" })).toEqual([]);
    expect(kinds({ collection: "new", href: "/products?collection=gone" })).toEqual([
      ["missing-collection", "gone"],
      ["empty-collection", "New"],
    ]);
    expect(kinds({ collection: "new", source: "offers" })).toEqual([]);
    expect(publishWarnings({ pages: [page({ collection: "gone" })], look: null, collections: null, offers: null })).toEqual([]);
  });

  it("finds the template's words and pictures, not a form's own hints, and nothing in a hidden section", () => {
    const props = { text: "Write your phone number here", body: "اكتبي رقم تليفونك هنا", messagePlaceholder: "Write your message here", image: "/xs/24/a.jpg", image2: "/xs/24/b.jpg" };
    expect(publishWarnings({ pages: [page(props)], look: null, collections, offers: null }).map((w) => [w.kind, w.count])).toEqual([
      ["sample-text", 2],
      ["template-pictures", 2],
    ]);
    expect(kinds(props, { settings: { hidden: true } })).toEqual([]);
  });

  it("says each kind once for a page, however many there are", () => {
    expect(kinds({ items: [{ href: "/?collection=gone" }, { href: "/?collection=lost" }, { href: "/?collection=gone" }] })).toEqual([["missing-collection", "gone", "lost"]]);
  });

  it("says where the first one is: the element, and the entry of its list", () => {
    const [warning] = publishWarnings({ pages: [page({ items: [{ href: "/about" }, { href: "/gone" }] }), about], look: null, collections, offers: null });
    expect(warning.place).toEqual({ sectionId: "s", elementId: "e", item: "items.1" });
    const look = readStoreLook({ logoUrl: null, themeSettings: { header: { menu: [{ label: "Old", href: "/old", kind: "url" }] } } });
    expect(publishWarnings({ pages: [about], look, collections, offers: null })[0]).toMatchObject({ page: null, part: "header" });
  });

  it("holds the announcement and the menu to what the store gives", () => {
    const look = readStoreLook({ logoUrl: null, themeSettings: { header: { announcement: { enabled: true, messages: ["شحن مجاني وخصم 10%", "Easy returns"] }, menu: [{ label: "Old", href: "/old", kind: "url" }] } } });
    const check = (offers: { freeShipping: boolean | null; discount: boolean | null } | null) => publishWarnings({ pages: [about], look, collections, offers }).map((w) => w.kind);
    expect(check({ freeShipping: false, discount: false })).toEqual(["broken-link", "free-shipping", "discount"]);
    expect(check({ freeShipping: true, discount: null })).toEqual(["broken-link"]);
    expect(check(null)).toEqual(["broken-link"]);
  });

  it("follows the links of the announcement, the header's own parts and the footer's strip", () => {
    const look = readStoreLook({
      logoUrl: null,
      themeSettings: {
        header: { announcement: { enabled: true, messages: ["Hello"], href: "/gone" }, zones: { base: { links: [{ id: "l1", type: "link", label: "Sale", href: "/no-page" }, { id: "l2", type: "link", label: "Empty" }] } } },
        footer: { features: [{ icon: "truck", label: "Fast", href: "/nowhere" }] },
      },
    });
    const found = publishWarnings({ pages: [about], look, collections, offers: null });
    expect(found.map((w) => [w.kind, w.part, w.details])).toEqual([
      ["broken-link", "header", ["/no-page"]],
      ["broken-link", "footer", ["/nowhere"]],
      ["broken-link", "announcement", ["/gone"]],
    ]);
  });
});
