import { describe, expect, it } from "vitest";
import { feminine, feminineText } from "./feminine";
import { withDigits } from "./digits";
import { getDictionary } from "./i18n";
import { addresseeOf } from "./storeMeta";
import { headerZonesByDevice, type HeaderZones } from "./xsLayout";
import { viewLabel } from "@/components/page-renderer/xs/XsProductGrid";

describe("the Arabic spoken to a woman", () => {
  it("changes whole words, marks and joined letters included, and nothing else", () => {
    expect(feminineText("اكتب بياناتك وسنتصل بك")).toBe("اكتبي بياناتك وسنتصل بك");
    expect(feminineText("تصفّح المتجر وأضف ما يعجبك")).toBe("تصفحي المتجر وأضيفي ما يعجبك");
    expect(feminineText("أي تفاصيل تساعد المندوب، 2 × Bag")).toBe("أي تفاصيل تساعد المندوب، 2 × Bag");
    expect(feminineText("الاختيارات")).toBe("الاختيارات");
  });

  it("covers the order form and the words made for a number, leaving the dictionary as it was", () => {
    const t = feminine(getDictionary("ar"));
    expect(t.form.chooseGovernorate).toBe("اختاري المحافظة");
    expect(getDictionary("ar").form.chooseGovernorate).toBe("اختر المحافظة");
    expect(feminine(getDictionary("ar"))).toBe(t);
  });

  it("tells apart words that share their letters", () => {
    expect(feminineText("أعد إرسال الرمز")).toBe("أعيدي إرسال الرمز");
    expect(feminineText("لم أعد أريده")).toBe("لم أعد أريده");
    expect(feminineText("حوّل المبلغ")).toBe("حوّلي المبلغ");
    expect(feminineText("معلومات حول المنتج")).toBe("معلومات حول المنتج");
    expect(feminineText("تُستخدم النقاط عند الدفع، وتُكسب من كل طلب")).toBe("تُستخدم النقاط عند الدفع، وتُكسب من كل طلب");
  });

  it("goes out with the store's digits, and leaves a store that asks for neither alone", () => {
    const words = { more: (n: number) => `اختر ${n === 3 ? "٣" : n} قطع` };
    expect(withDigits(words, null)).toBe(words);
    expect(withDigits(words, { addressee: "woman" }).more(3)).toBe("اختاري ٣ قطع");
    expect(withDigits(words, { addressee: "woman", digits: "latin" }).more(3)).toBe("اختاري 3 قطع");
    expect(withDigits(words, { digits: "latin" }).more(3)).toBe("اختر 3 قطع");
  });
});

describe("the \"Speak to a woman\" switch", () => {
  it("is read where the API writes it: on the checkout itself, beside the fields", () => {
    const asked = { email: "hidden", notes: "optional", address_feminine: true } as never;
    expect(addresseeOf({ checkout: asked })).toEqual({ addressee: "woman" });
    expect(addresseeOf({ checkout: { email: "hidden" } as never })).toEqual({});
    expect(addresseeOf({ checkout: undefined as never })).toEqual({});
  });
});

describe("a card's \"Choose {option}\"", () => {
  it("names the option, unless it is in the other language", () => {
    expect(viewLabel("Choose {option}", "Colour", "en")).toBe("Choose Colour");
    expect(viewLabel("Choose {option}", "الخيار", "en")).toBe("Choose options");
    expect(viewLabel("اختر {option}", "Colour", "ar", { addressee: "woman" })).toBe("اختاري");
    expect(viewLabel("اختاري {option}", "اللون", "ar")).toBe("اختاري اللون");
    expect(viewLabel("Choose {option}", "", "en")).toBe("Choose");
    expect(viewLabel("View", "Colour", "en")).toBe("View");
  });
});

describe("a phone's own header", () => {
  it("leaves the row of links to the phone menu", () => {
    const menu = { menu: [{ id: "menu", type: "menu" }], icons: [{ id: "cart", type: "cart" }] };
    const zones = headerZonesByDevice({ base: menu, mobile: menu }, {} as HeaderZones);
    expect(zones.base.menu.map((part) => part.type)).toEqual(["menu"]);
    expect(zones.mobile.menu).toEqual([]);
    expect(zones.mobile.icons.map((part) => part.type)).toEqual(["cart", "phone"]);
  });
});
