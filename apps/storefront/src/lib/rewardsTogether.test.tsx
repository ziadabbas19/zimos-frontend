import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { cartRewardsShipFree, type CartRewardsQuote } from "@store-builder/api-client";
import { appliedTogether, previewApplied } from "@store-builder/ui/cart-rewards";
import { CouponField } from "@/components/offers/CouponField";
import { cartTotal } from "./cartRewards";

// The discount and free shipping given together (the quote's `applied` and
// `appliedShipping`), and the one field a discount code is typed in.

const label = (en: string, ar: string) => ({ en, ar });
const DISCOUNT = { type: "percent", value: 5, thresholdAmount: 200000, label: label("5% off", "خصم 5%"), amount: 10000, freeShipping: false } as const;
const FREE = { type: "free_shipping", value: null, thresholdAmount: 150000, label: label("Free shipping", "شحن مجاني"), amount: 7000, freeShipping: true } as const;
const quote = (applied: unknown, appliedShipping?: unknown) => ({ applied, appliedShipping, discountAmount: 10000 }) as unknown as CartRewardsQuote;

afterEach(() => cleanup());

describe("rewards given together", () => {
  it("ships free on its own or beside a discount, and not with a quote from an older API", () => {
    expect(cartRewardsShipFree(quote(FREE))).toBe(true);
    expect(cartRewardsShipFree(quote(DISCOUNT, FREE))).toBe(true);
    expect(cartRewardsShipFree(quote(DISCOUNT, null))).toBe(false);
    expect(cartRewardsShipFree(quote(DISCOUNT))).toBe(false);
    expect(cartRewardsShipFree(null)).toBe(false);
  });

  it("names both, and the one alone as before", () => {
    expect(appliedTogether(DISCOUNT, FREE)?.label).toEqual(label("5% off + Free shipping", "خصم 5% + شحن مجاني"));
    expect(appliedTogether(DISCOUNT, null)?.label).toEqual(DISCOUNT.label);
    expect(appliedTogether(null, undefined)).toBeNull();
  });

  it("the preview gives both only when the store does", () => {
    expect(previewApplied([DISCOUNT, FREE], 250000)?.label.en).toBe("5% off");
    expect(previewApplied([DISCOUNT, FREE], 250000, { stackFreeShipping: true })?.label.en).toBe("5% off + Free shipping");
    expect(previewApplied([DISCOUNT, FREE], 160000, { stackFreeShipping: true })?.label.en).toBe("Free shipping");
  });

  it("the total takes the discount off and adds no fee", () => {
    expect(cartTotal({ subtotal: 259800, shipping: 0, rewards: quote(DISCOUNT, FREE) })).toBe(249800);
  });
});

describe("the discount code field", () => {
  it("applies on the button and on Enter without submitting the order form, and removes", () => {
    const onApply = vi.fn();
    const onRemove = vi.fn();
    const onSubmit = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const form = (code: string) => (
      <form onSubmit={onSubmit}>
        <CouponField id="c" code={code} note={`note ${code}`} onApply={onApply} onRemove={onRemove} />
      </form>
    );
    const { rerender } = render(form(""));
    const box = screen.getByRole("textbox");
    const [apply] = screen.getAllByRole("button");
    fireEvent.click(apply);
    expect(onApply).not.toHaveBeenCalled();
    fireEvent.change(box, { target: { value: " nare10 " } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(onApply).toHaveBeenLastCalledWith("NARE10");
    fireEvent.change(box, { target: { value: "nare20" } });
    fireEvent.click(apply);
    expect(onApply).toHaveBeenLastCalledWith("NARE20");
    rerender(form("NARE20"));
    expect(screen.getByText("note NARE20")).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
