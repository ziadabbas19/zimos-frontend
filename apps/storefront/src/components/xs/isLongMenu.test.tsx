import { describe, expect, it } from "vitest";
import { isLongMenu } from "./XsHeader";

const menu = (...labels: string[]) => labels.map((label) => ({ label }));

describe("a menu too long for one line on a small laptop", () => {
  it("counts the links, and how long their names are", () => {
    expect(isLongMenu(menu("Home", "Shop", "About", "Contact"))).toBe(false);
    expect(isLongMenu(menu(...Array.from({ length: 8 }, () => "Shop")))).toBe(true);
    expect(isLongMenu(menu("الرئيسية", "كل المنتجات", "قمصان نوم", "بيجامات حرير", "أطقم العرايس", "من نحن", "الأسئلة الشائعة"))).toBe(true);
  });
});
