import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
  useSelectedLayoutSegments: () => [],
  useSelectedLayoutSegment: () => null,
}));

import FloatingToolbar from "./FloatingToolbar";

const INFO = { workspaceId: "shop", id: "shop", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: {}, orderBump: null } as unknown as StoreInfo;
const show = (props: Partial<Parameters<typeof FloatingToolbar>[0]> = {}) =>
  render(
    <StoreContextProvider locale="en" store={INFO}>
      <FloatingToolbar settings={{ offer: null }} whatsapp={null} onCartClick={() => {}} {...props} />
    </StoreContextProvider>
  );
const names = () => screen.getAllByRole("link").map((a) => a.textContent);

afterEach(cleanup);

describe("the phone's floating bar", () => {
  it("has the offers in the middle and WhatsApp at the end", () => {
    show({ settings: { offer: { label: "Offers", href: "/products?collection=offers" } }, whatsapp: "https://wa.me/20100" });
    expect(names()).toEqual(["Home", "Sections", "Offers", "Search", "WhatsApp"]);
  });

  it("has the cart where the store has no WhatsApp", () => {
    show();
    expect(names()).toEqual(["Home", "Sections", "Search", "Cart"]);
  });

  it("opens a template's phone menu from Sections", () => {
    const opened = vi.fn();
    const toggle = document.createElement("button");
    toggle.className = "xs-phone__toggle";
    toggle.onclick = opened;
    document.body.append(toggle);
    show();
    fireEvent.click(screen.getByRole("link", { name: "Sections" }));
    expect(opened).toHaveBeenCalledOnce();
    toggle.remove();
  });
});
