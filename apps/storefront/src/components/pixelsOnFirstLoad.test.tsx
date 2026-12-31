import { useEffect, type ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { StorePixel } from "@/lib/adPixels";
import { trackPurchaseOnce } from "@/lib/track";
import { TrackingPixels } from "./TrackingPixels";

const fbq = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/orders/o1", useSearchParams: () => new URLSearchParams() }));
// As next/script: the snippet runs in the script's own effect.
vi.mock("next/script", () => ({
  default: function Script({ id }: { id?: string; children?: ReactNode }) {
    useEffect(() => {
      if (id === "zimos-meta-pixel") (window as unknown as { fbq: unknown }).fbq = fbq;
    }, [id]);
    return null;
  },
}));

const PIXELS: StorePixel[] = [{ platform: "meta", pixelId: "123456789012345", scope: { type: "all", ids: [] } }];

function ThankYou() {
  useEffect(() => trackPurchaseOnce("o1", { valueMinor: 20000, currency: "EGP" }), []);
  return null;
}
const purchases = () => fbq.mock.calls.filter((call) => call[2] === "Purchase");

beforeEach(() => localStorage.clear());
afterEach(cleanup);

it("an order's Purchase, sent before the pixels' scripts are on the page, reaches them once they are", () => {
  const { rerender } = render(<ThankYou />);
  expect(localStorage.getItem("zimos_purchase_tracked_o1")).toBe("1");
  rerender(
    <>
      <ThankYou />
      <TrackingPixels pixels={PIXELS} />
    </>
  );
  expect(purchases()).toEqual([["trackSingle", "123456789012345", "Purchase", expect.objectContaining({ value: 200, currency: "EGP" }), { eventID: "o1" }]]);
});
