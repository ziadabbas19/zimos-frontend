import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { StorefrontProduct } from "@store-builder/api-client";
import { writePick } from "@/lib/pagePicks";
import { FunnelLastCall } from "./FunnelLastCall";

vi.mock("@/lib/StoreContext", () => ({
  useStore: () => ({ locale: "en", t: { funnel: { continuing: "One moment…" } }, money: (n: number, c: string) => `${c} ${n}` }),
}));

let watch: (entries: Array<{ target: Element; isIntersecting: boolean; boundingClientRect: { top: number } }>) => void;

const product = {
  id: "p1",
  variants: [
    { id: "s", inStock: true, priceAmount: 100, currency: "EGP" },
    { id: "m", inStock: true, priceAmount: 120, currency: "EGP" },
  ],
} as unknown as StorefrontProduct;

function show(props: Partial<Parameters<typeof FunnelLastCall>[0]> = {}) {
  const onGo = vi.fn();
  render(
    <>
      <button data-funnel-action="clicked_through" data-funnel-source="top">Top</button>
      <button data-funnel-action="clicked_through" data-funnel-source="end">End</button>
      <FunnelLastCall call={{ elementId: "end", label: "Order now" }} product={product} pending={false} error={null} onGo={onGo} {...props} />
    </>
  );
  return onGo;
}
const see = (name: string, isIntersecting: boolean, top = 900) =>
  act(() => watch([{ target: screen.getByText(name), isIntersecting, boundingClientRect: { top } }]));
const bar = () => screen.getByText(/Order now|One moment/).closest("[aria-hidden]")!;

beforeEach(() => {
  window.sessionStorage.clear();
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: typeof watch) {
        watch = callback;
      }
      observe() {}
      disconnect() {}
    }
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the bar of a page that ends with its own button", () => {
  it("shows between the page's buttons and never over them", () => {
    show();
    expect(bar().getAttribute("aria-hidden")).toBe("true");
    see("Top", false, -50);
    expect(bar().getAttribute("aria-hidden")).toBe("false");
    see("End", true, 400);
    expect(bar().getAttribute("aria-hidden")).toBe("true");
    // Past the last button: the page is over.
    see("End", false, -20);
    expect(bar().getAttribute("aria-hidden")).toBe("true");
  });

  it("follows the picked option's price and moves on as the page's own button would", () => {
    const onGo = show();
    see("Top", false, -50);
    expect(screen.getByText("EGP 100")).toBeTruthy();
    act(() => writePick("variant", "p1", "m"));
    expect(screen.getByText("EGP 120")).toBeTruthy();
    fireEvent.click(screen.getByText("Order now"));
    expect(onGo).toHaveBeenCalledWith("end");
  });

  it("holds every button while the next step opens, and says when it could not", () => {
    show({ pending: true, error: "Try again" });
    expect((screen.getByText("Top") as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole("alert").textContent).toBe("Try again");
  });
});
