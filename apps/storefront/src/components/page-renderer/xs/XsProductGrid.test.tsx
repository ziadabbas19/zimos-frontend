import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, createEvent, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import type { StorefrontProduct } from "@store-builder/api-client";
import type { CardExtras } from "@/lib/xsCard";

vi.mock("@/components/StoreRoute", () => ({
  StoreLink: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useStoreBasePath: () => "",
}));
vi.mock("@/components/QuickAddButton", () => ({ QuickAddButton: ({ label }: { label: string }) => <button type="button">{label}</button> }));

const { StoreContextProvider } = await import("@/lib/StoreContext");
const { XsShopGrid } = await import("@/components/xs/XsShopGrid");

const product = (id: string, over: Record<string, unknown> = {}) =>
  ({
    id,
    slug: id,
    name: `Coat ${id}`,
    media: [
      { url: `https://media.example.com/${id}-front.jpg`, position: 0 },
      { url: `https://media.example.com/${id}-back.jpg`, position: 1 },
    ],
    variants: [{ id: `${id}-v`, sku: id, optionValues: {}, priceAmount: 40000, compareAtAmount: 50000, currency: "EGP", weightGrams: null, inStock: true }],
    offers: [],
    ...over,
  }) as unknown as StorefrontProduct;

function shop(products: StorefrontProduct[], cardExtras?: Partial<CardExtras>) {
  const store = { workspaceId: "ws1", id: "ws1", slug: "shop", name: "Shop", currency: "EGP", cardExtras: cardExtras && { button: false, saving: false, colours: false, stars: false, ...cardExtras } } as never;
  return (
    <StoreContextProvider locale="en" store={store}>
      <XsShopGrid look="23" workspaceId="ws1" products={products} currency="EGP" locale="en" />
    </StoreContextProvider>
  );
}

afterEach(cleanup);

/** jsdom drops `pointerType` from a pointer event. */
function enter(node: Element, pointerType: "mouse" | "touch") {
  const event = createEvent.pointerOver(node);
  Object.defineProperty(event, "pointerType", { value: pointerType });
  fireEvent(node, event);
  fireEvent.pointerOut(node);
}

describe("the shop's grid in a template's look", () => {
  it("shows the page of results it is given, not the first one again", async () => {
    const view = render(shop([product("a")]));
    expect((await screen.findAllByText("Coat a")).length).toBeGreaterThan(0);
    view.rerender(shop([product("b")]));
    expect(screen.queryByText("Coat a")).toBeNull();
    expect(screen.getAllByText("Coat b").length).toBeGreaterThan(0);
  });

  it("asks for a card's second picture only once a mouse is on it, never for a finger", async () => {
    const { container } = render(shop([product("a"), product("b")]));
    await screen.findAllByText("Coat a");
    const backs = () => container.querySelectorAll(".xs-products__img--alt");
    const media = container.querySelectorAll(".xs-products__media");
    expect(backs()).toHaveLength(0);
    enter(media[0], "touch");
    expect(backs()).toHaveLength(0);
    enter(media[0], "mouse");
    expect(backs()).toHaveLength(1);
    // It takes the front's place when it has arrived.
    expect(backs()[0].hasAttribute("data-loaded")).toBe(false);
    fireEvent.load(backs()[0]);
    expect(backs()[0].hasAttribute("data-loaded")).toBe(true);
  });

  it("keeps the template's card until the merchant adds to it", async () => {
    const { container } = render(shop([product("a", { stars: { average: 4.5, count: 3 } })]));
    await screen.findAllByText("Coat a");
    expect(container.querySelector(".xs-products__extras")).toBeNull();
  });

  it("centres the card's words and stands the discount badge under the picture only when asked to", () => {
    const { container, rerender } = render(shop([product("a")]));
    const badge = () => container.querySelector(".xs-products__badge")!;
    expect(badge().closest(".xs-products__media")).not.toBeNull();
    expect(container.querySelector("[data-card-centred]")).toBeNull();
    rerender(shop([product("b")], { centred: true, badgeUnder: true }));
    expect(container.querySelectorAll(".xs-products__badge")).toHaveLength(1);
    expect(badge().closest(".xs-products__media")).toBeNull();
    expect(badge().parentElement?.className).toBe("xs-products__under");
    expect(container.querySelector("[data-card-centred]")).not.toBeNull();
  });

  it("says the merchant's own words on the card, with the product's option in them", () => {
    const { container, rerender } = render(shop([product("a", { variants: [{ id: "v", optionValues: { Colour: "Navy" }, priceAmount: 40000, inStock: true }] })], { view: "Choose {option}" }));
    expect(container.querySelector(".xs-products__view")?.textContent).toBe("Choose Colour");
    rerender(shop([product("b")], { view: "" }));
    expect(container.querySelector(".xs-products__view")?.textContent).toBe("Quick View");
  });

  it("adds what the merchant switched on: the saving, the stars and a button", async () => {
    const sizes = [
      { id: "m", sku: "m", optionValues: { Size: "M" }, priceAmount: 40000, compareAtAmount: null, currency: "EGP", weightGrams: null, inStock: true },
      { id: "l", sku: "l", optionValues: { Size: "L" }, priceAmount: 40000, compareAtAmount: null, currency: "EGP", weightGrams: null, inStock: true },
    ];
    render(shop([product("a", { stars: { average: 4.5, count: 3 } }), product("b", { variants: sizes })], { button: true, saving: true, stars: true }));
    // One thing to buy: added from here. Sizes to choose from: its own page.
    expect(await screen.findByRole("button", { name: "Add to cart" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Choose options" }).getAttribute("href")).toBe("/products/b");
    expect(screen.getAllByText(/save/i)).toHaveLength(1);
    expect(screen.getByText("(3)")).toBeTruthy();
  });
});
