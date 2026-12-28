// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { StorefrontProduct } from "@store-builder/api-client";
import { PLAIN_CARD, cardColours, readCardExtras } from "./xsCard";

const variant = (optionValues: Record<string, string>, inStock = true) => ({ id: JSON.stringify(optionValues), optionValues, inStock }) as unknown as StorefrontProduct["variants"][number];

describe("what a product card also shows", () => {
  it("is the template's own card until the merchant switches something on", () => {
    expect(readCardExtras(undefined)).toEqual(PLAIN_CARD);
    expect(readCardExtras({ cardButton: "yes", cardStars: 1 })).toEqual(PLAIN_CARD);
    expect(readCardExtras({ cardButton: true, cardStars: true })).toEqual({ button: true, saving: false, colours: false, stars: true, framed: false, view: "" });
    expect(readCardExtras({ card: "button" }).framed).toBe(true);
    expect(readCardExtras({ card: "round" })).toEqual(PLAIN_CARD);
    expect(readCardExtras({ cardView: " Choose {option} " }).view).toBe("Choose {option}");
    expect(readCardExtras({ cardView: 7 })).toEqual(PLAIN_CARD);
  });

  it("takes the colours from the swatches picked for them, else from their names, in the merchant's order", () => {
    const product = {
      variants: [variant({ اللون: "أسود", المقاس: "M" }), variant({ اللون: "كحلي ملكي", المقاس: "M" }), variant({ اللون: "أحمر", المقاس: "M" }, false)],
      options: [{ name: "اللون", values: ["كحلي ملكي", "أسود", "أحمر"], swatches: { "كحلي ملكي": "#1B2A6B" } }],
    };
    const colours = cardColours(product);
    // A colour that is sold out has no dot.
    expect(colours.map((c) => c.name)).toEqual(["كحلي ملكي", "أسود"]);
    expect(colours[0].hex).toBe("#1B2A6B");
  });

  it("has none for a product without colours", () => {
    expect(cardColours({ variants: [variant({ Size: "M" })] })).toEqual([]);
  });
});
