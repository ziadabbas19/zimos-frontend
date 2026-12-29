import { describe, expect, it } from "vitest";
import type { UiFunnel } from "./funnelAdapter";
import { stepPageTree } from "./funnelPages";
import { starterTextCount, starterTextSteps, withProductName } from "./starterText";

/** A ready page tells the merchant what to write; the editor has to know which pages still do. */
describe("a ready page's example text", () => {
  it("is found in both languages and in the one-product page", () => {
    for (const locale of ["en", "ar"] as const) {
      expect(starterTextCount(stepPageTree("landing", locale))).toBeGreaterThan(5);
      expect(starterTextCount(stepPageTree("sales", locale, "single-product"))).toBeGreaterThan(5);
    }
  });

  it("is not a finished line such as the order button, nor the merchant's own words", () => {
    const page = stepPageTree("custom", "en");
    const elements = page.sections[0].rows[0].columns[0].elements;
    elements[0].props = { ...elements[0].props, text: "Write with this pen for a year" };
    elements[1].props = { ...elements[1].props, text: "Order now" };
    expect(starterTextCount(page)).toBe(0);
  });

  it("names the steps that still hold some, in the funnel's order", () => {
    const funnel = {
      steps: [
        { key: "a", name: "Product page", tree: stepPageTree("landing", "en") },
        { key: "b", name: "Written", tree: { version: 1, sections: [] } },
        { key: "c", name: "Thanks", tree: stepPageTree("thank_you", "ar") },
      ],
    } as unknown as UiFunnel;
    expect(starterTextSteps(funnel).map((s) => s.name)).toEqual(["Product page", "Thanks"]);
  });

  it("gives its opening headline to the product", () => {
    const page = stepPageTree("landing", "ar") as unknown as Record<string, unknown>;
    const named = withProductName(page, "قميص منقّط");
    expect(JSON.stringify(named)).toContain("قميص منقّط");
    expect(starterTextCount(named as never)).toBe(starterTextCount(page as never) - 1);
    expect(withProductName(page, " ")).toBe(page);
  });
});
