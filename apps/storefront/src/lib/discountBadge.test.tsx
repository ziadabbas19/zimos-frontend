import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { useDiscountBadge } from "./discountBadge";
import { readDiscountBadge } from "./discountBadgeSetting";
import { StoreContextProvider } from "./StoreContext";

function Badge({ was, locale }: { was: number; locale: "ar" | "en" }) {
  return <p>{useDiscountBadge(locale, "EGP")(10000, was, (percent) => `own ${percent}`) ?? "none"}</p>;
}
const said = (saved: unknown, was: number, locale: "ar" | "en" = "en") =>
  render(
    <StoreContextProvider locale={locale} store={{ workspaceId: "s", currency: "EGP", discountBadge: readDiscountBadge(saved) } as never}>
      <Badge was={was} locale={locale} />
    </StoreContextProvider>
  ).container.textContent;

afterEach(cleanup);

describe("the store's discount badge", () => {
  it("leaves each page its own words until the store chooses, and ignores what it can't read", () => {
    expect(said(undefined, 12500)).toBe("own 20");
    expect(said({ style: "loud", min: "3" }, 12500)).toBe("own 20");
    expect(said({ style: "percent" }, 10000)).toBe("none");
  });

  it("says the percent or the amount, in either language", () => {
    expect(said({ style: "percent" }, 12500)).toBe("Save 20%");
    expect(said({ style: "amount" }, 12500)).toMatch(/^Save EGP.25(\.00)?$/);
    expect(said({ style: "amount" }, 12500, "ar")).toMatch(/^وفّر .*٢٥/);
  });

  it("stays quiet under the least the store announces", () => {
    expect(said({ min: 5 }, 10300)).toBe("none");
    expect(said({ min: 5 }, 12500)).toBe("own 20");
  });
});
