import { describe, expect, it } from "vitest";
import { parseOptionValues } from "./VariantForm";

describe("a variant's options as they are typed", () => {
  it("are split on the Arabic comma as on the English one", () => {
    expect(parseOptionValues("المقاس=كبير، اللون=أحمر").options).toEqual({ المقاس: "كبير", اللون: "أحمر" });
    expect(parseOptionValues("Size=L, Color=Red")).toEqual({ options: { Size: "L", Color: "Red" }, bad: [] });
  });

  it("names what is not an option and its value, instead of dropping it", () => {
    expect(parseOptionValues("Size=L, Red, Color=").bad).toEqual(["Red", "Color="]);
  });
});
