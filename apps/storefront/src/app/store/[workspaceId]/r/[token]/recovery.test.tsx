import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import type { CartLine, LostOrderRecovery } from "@store-builder/api-client";
import { StoreContextProvider } from "@/lib/StoreContext";

// A recovery link opened on the phone the cart was left on: what is still in
// the cart stays as it is, the rest comes back whole.

const replace = vi.fn();
const state = vi.hoisted(() => ({ items: [] as unknown[], cart: [] as unknown[], loading: false, addItem: null as unknown as ReturnType<typeof import("vitest").vi.fn> }));
vi.mock("next/navigation", () => ({ useParams: () => ({ workspaceId: "ws1", token: "abc" }), useRouter: () => ({ replace }) }));
vi.mock("@/components/StoreRoute", () => ({
  StoreLink: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
  useStoreBasePath: () => "",
}));
vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () => ({
    request: async () => ({ recovery: { contact: { fullName: null, phone: null, email: null }, shippingAddress: null, items: state.items, source: "store", couponCode: null } satisfies Partial<Record<keyof LostOrderRecovery, unknown>> }),
  }),
}));
vi.mock("@/lib/CartProvider", () => ({ useCart: () => ({ cart: { items: state.cart }, isLoading: state.loading, addItem: state.addItem }) }));

const { default: RecoveryPage } = await import("./page");
const page = () => (
  <StoreContextProvider locale="en" store={null}>
    <RecoveryPage />
  </StoreContextProvider>
);
const line = (over: Partial<CartLine>) => ({ id: "l1", variantId: "v1", offerId: null, quantity: 1, ...over }) as CartLine;
const MUG = { variantId: "v1", offerId: null, quantity: 1 };

beforeEach(() => {
  replace.mockReset();
  state.items = [MUG];
  state.cart = [];
  state.loading = false;
  state.addItem = vi.fn(async () => {});
});
afterEach(cleanup);

describe("a recovery link", () => {
  it("adds nothing the cart still holds", async () => {
    state.cart = [line({})];
    render(page());
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/checkout"));
    expect(state.addItem).not.toHaveBeenCalled();
  });

  it("waits for the cart before it compares", async () => {
    state.loading = true;
    const view = render(page());
    await new Promise((done) => setTimeout(done, 20));
    expect(state.addItem).not.toHaveBeenCalled();
    state.loading = false;
    state.cart = [line({})];
    view.rerender(page());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(state.addItem).not.toHaveBeenCalled();
  });

  it("brings a line back with its options, its answers and its combo", async () => {
    const options = [{ groupId: "g1", choiceIds: ["large"] }];
    state.items = [
      { ...MUG, options, customizations: { f1: "Ahmed" } },
      { variantId: "v2", offerId: null, quantity: 2, comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v2" }] },
    ];
    // The same product with other answers is another line.
    state.cart = [line({ customizations: [{ fieldId: "f1", type: "text", label: { ar: "", en: "" }, value: "Sara" }] as CartLine["customizations"] })];
    render(page());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(state.addItem.mock.calls).toEqual([
      ["v1", undefined, 1, { f1: "Ahmed" }, options],
      [{ comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v2" }] }, undefined, 2],
    ]);
  });

  it("knows a personalised line and a combo it already holds", async () => {
    state.items = [
      { ...MUG, options: [{ groupId: "g1", choiceIds: ["b", "a"] }], customizations: { f1: "Ahmed" } },
      { variantId: "v2", offerId: null, quantity: 1, comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v2" }] },
    ];
    state.cart = [
      line({ options: [{ groupId: "g1", groupName: "Size", choices: [{ choiceId: "a", name: "A", priceDeltaAmount: 0 }, { choiceId: "b", name: "B", priceDeltaAmount: 0 }] }], customizations: [{ fieldId: "f1", type: "text", label: { ar: "", en: "" }, value: "Ahmed" }] as CartLine["customizations"] }),
      line({ id: "l2", variantId: "v2", comboId: "c1", comboSelection: [{ itemId: "i1", variantId: "v2" }] }),
    ];
    render(page());
    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(state.addItem).not.toHaveBeenCalled();
  });

  it("says when a product could not come back, and leads on with the rest", async () => {
    state.items = [MUG, { ...MUG, variantId: "v2" }];
    state.addItem = vi.fn(async (id: string) => {
      if (id === "v2") throw new Error("sold out");
    });
    render(page());
    expect(await screen.findByText("Some of your order couldn't come back")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Continue to checkout" }).getAttribute("href")).toBe("/checkout");
    expect(replace).not.toHaveBeenCalled();
  });

  it("leads to the store when nothing came back", async () => {
    state.addItem = vi.fn(async () => {
      throw new Error("gone");
    });
    render(page());
    expect((await screen.findByRole("link", { name: "Go to the store" })).getAttribute("href")).toBe("/");
  });
});
