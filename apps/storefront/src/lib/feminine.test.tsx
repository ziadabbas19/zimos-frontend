import { describe, expect, it } from "vitest";
import { feminine, feminineText } from "./feminine";
import { getDictionary } from "./i18n";
import { headerZonesByDevice, type HeaderZones } from "./xsLayout";
import { viewLabel } from "@/components/page-renderer/xs/XsProductGrid";

describe("the Arabic spoken to a woman", () => {
  it("changes whole words, marks and joined letters included, and nothing else", () => {
    expect(feminineText("اكتب بياناتك وهنتصل بيك")).toBe("اكتبي بياناتك وهنتصل بيكي");
    expect(feminineText("تصفّح المتجر وضيف اللي يعجبك")).toBe("تصفحي المتجر وضيفي اللي يعجبك");
    expect(feminineText("أي تفاصيل تساعد المندوب، 2 × Bag")).toBe("أي تفاصيل تساعد المندوب، 2 × Bag");
    expect(feminineText("الاختيارات")).toBe("الاختيارات");
  });

  it("covers the order form and the words made for a number, leaving the dictionary as it was", () => {
    const t = feminine(getDictionary("ar"));
    expect(t.form.chooseGovernorate).toBe("اختاري المحافظة");
    expect(t.form.errors.summary(3)).toContain("صححي");
    expect(getDictionary("ar").form.chooseGovernorate).toBe("اختر المحافظة");
    expect(feminine(getDictionary("ar"))).toBe(t);
  });
});

describe("a card's \"Choose {option}\"", () => {
  it("names the option, unless it is in the other language", () => {
    expect(viewLabel("Choose {option}", "Colour", "en")).toBe("Choose Colour");
    expect(viewLabel("Choose {option}", "الخيار", "en")).toBe("Choose options");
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
