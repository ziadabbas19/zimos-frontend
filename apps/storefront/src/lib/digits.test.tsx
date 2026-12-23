import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { getDictionary, formatNumber } from "./i18n";
import { withDigits } from "./digits";
import { formatWithFormat, isCustomFormat } from "./moneyFormat";
import { numberFormatOf } from "./shopperDisplay";
import { StoreContextProvider, useStore, type StoreInfo } from "./StoreContext";

afterEach(cleanup);

const chosen = numberFormatOf({ shopperDisplay: { digits: "latin", wholePrices: true } });
/** Without the marks that only turn the reading direction. */
const plain = (text: string) => text.replace(/[\u200e\u200f\u061c]/g, "").replace(/\u00a0/g, " ");

describe("how the store writes its numbers", () => {
  it("changes nothing for a store that never chose", () => {
    const words = getDictionary("ar");
    expect(numberFormatOf({})).toEqual({});
    expect(numberFormatOf({ shopperDisplay: { digits: "roman", wholePrices: "yes" } })).toEqual({});
    expect(isCustomFormat({})).toBe(false);
    expect(withDigits(words, {})).toBe(words);
    expect(withDigits(words, null)).toBe(words);
    expect(formatNumber(1970, "ar", null)).toBe("١٬٩٧٠");
  });

  it("writes 1, 2, 3 in Arabic, and drops .00 but never piastres", () => {
    expect(plain(formatWithFormat(197000, "EGP", "ar-EG", chosen))).toBe("1,970 ج.م.");
    expect(plain(formatWithFormat(197050, "EGP", "ar-EG", chosen))).toBe("1,970.50 ج.م.");
    expect(formatNumber(1970, "ar", chosen)).toBe("1,970");
  });

  it("turns the words too, inside lists, groups and counts", () => {
    const words = { a: "١٤ يوم", list: ["٣"], deep: { off: "١٢٫٥٪" }, count: (n: number) => `باقي ${n === 2 ? "٢" : n}` };
    const out = withDigits(words, chosen);
    expect([out.a, out.list[0], out.deep.off, out.count(2)]).toEqual(["14 يوم", "3", "12.5%", "باقي 2"]);
    // One copy per set of words, so a component's props stay the same object.
    expect(withDigits(words, chosen)).toBe(out);
  });

  it("reaches a component through the store context", () => {
    function Price() {
      const { money, intlLocale } = useStore();
      return <p>{plain(money(100000)) + " " + new Intl.NumberFormat(intlLocale).format(12)}</p>;
    }
    const store = { currency: "EGP", currencyFormat: chosen } as unknown as StoreInfo;
    render(
      <StoreContextProvider locale="ar" store={store}>
        <Price />
      </StoreContextProvider>
    );
    expect(screen.getByText("1,000 ج.م. 12")).toBeTruthy();
  });
});
