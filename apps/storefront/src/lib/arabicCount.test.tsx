import { describe, expect, it } from "vitest";
import { AR_PRODUCTS, arCount } from "./arabicCount";
import { withDigits } from "./digits";
import { getDictionary } from "./i18n";

describe("a counted noun in Arabic", () => {
  it("changes its word with the number", () => {
    const said = [0, 1, 2, 3, 10, 11, 99, 100, 102, 103, 111].map((n) => arCount(n, AR_PRODUCTS));
    expect(said).toEqual([
      "٠ منتج",
      "منتج واحد",
      "منتجين",
      "٣ منتجات",
      "١٠ منتجات",
      "١١ منتجًا",
      "٩٩ منتجًا",
      "١٠٠ منتج",
      "١٠٢ منتج",
      "١٠٣ منتجات",
      "١١١ منتجًا",
    ]);
  });

  it("is what the store's own words use, in the digits it asked for", () => {
    const t = getDictionary("ar");
    expect(t.catalog.count(2)).toBe("منتجان");
    expect(t.catalog.showResults(2)).toBe("عرض منتجين");
    expect(t.shop.itemsInCart(12)).toBe("١٢ منتجًا في سلتك");
    expect(t.form.errors.summary(1)).toBe("راجع حقلًا واحدًا أعلاه.");
    expect(t.track.errors.rateLimitedIn(5)).toBe("محاولات كثيرة. حاول مرة أخرى بعد ٥ دقائق.");
    expect(withDigits(t, { digits: "latin" } as never).common.cartWithCount(12)).toBe("السلة: 12 منتجًا");
  });
});
