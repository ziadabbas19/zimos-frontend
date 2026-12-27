import { describe, expect, it } from "vitest";
import type { ProductOptionDisplay, Variant } from "@store-builder/api-client";
import { fake } from "@/test/mocks";
import { valuesWithoutPicture } from "./ProductOptionsDisplaySection";

const variant = (colour: string, imageUrl: string | null = null) => fake<Variant>({ status: "active", optionValues: { Colour: colour }, imageUrl } as never);
const option = (over: Partial<ProductOptionDisplay> = {}) => fake<ProductOptionDisplay>({ name: "Colour", values: ["Red", "Blue"], displayType: "text", ...over });

describe("valuesWithoutPicture", () => {
  it("names the colours left without a picture once another has one", () => {
    expect(valuesWithoutPicture(option(), [variant("Red", "/r.jpg"), variant("Blue")])).toEqual(["Blue"]);
    expect(valuesWithoutPicture(option({ images: { Blue: "/b.jpg" } }), [variant("Red"), variant("Blue")])).toEqual(["Red"]);
  });

  it("says nothing where no colour has one, all have, or the option is not a colour", () => {
    expect(valuesWithoutPicture(option(), [variant("Red"), variant("Blue")])).toEqual([]);
    expect(valuesWithoutPicture(option(), [variant("Red", "/r.jpg"), variant("Blue", "/b.jpg")])).toEqual([]);
    expect(valuesWithoutPicture(option({ name: "Size", values: ["M", "L"], images: { M: "/m.jpg" } }), [])).toEqual([]);
  });
});
