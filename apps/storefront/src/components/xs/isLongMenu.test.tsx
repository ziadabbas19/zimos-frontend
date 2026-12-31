import { describe, expect, it } from "vitest";
import { isLongMenu, isLongName } from "./XsHeader";

const menu = (...labels: string[]) => labels.map((label) => ({ label }));

describe("a menu too long for one line on a small laptop", () => {
  it("counts the links, and how long their names are", () => {
    expect(isLongMenu(menu("Home", "Shop", "About", "Contact"))).toBe(false);
    expect(isLongMenu(menu(...Array.from({ length: 8 }, () => "Shop")))).toBe(true);
    expect(isLongMenu(menu("الرئيسية", "كل المنتجات", "قمصان نوم", "بيجامات حرير", "أطقم العرايس", "من نحن", "الأسئلة الشائعة"))).toBe(true);
  });
});

describe("a store's name too long for one line on a phone", () => {
  it("counts its letters, fewer where the look spaces them", () => {
    expect(isLongName("01", "Uokids Store")).toBe(false);
    expect(isLongName("03", "Uokids Store")).toBe(true);
    expect(isLongName("01", "متجر نادية للإكسسوارات")).toBe(true);
    expect(isLongName("03", "Naré")).toBe(false);
  });
});
