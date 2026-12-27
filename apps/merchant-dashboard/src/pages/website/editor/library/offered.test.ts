import { describe, expect, it } from "vitest";
import { BLOCK_PRESETS } from "../blocks";
import { XS_ONLY } from "../xsBlocks";
import { LIBRARY_PRESETS, isXsPreset, offeredPresets, purposesOf } from "./purposes";

describe("the library a store is offered", () => {
  it("leaves out the imported templates' bands on a store that wears none of them (VITE_XS_ONLY_ENABLED off)", () => {
    if (XS_ONLY) return;
    const offered = offeredPresets(LIBRARY_PRESETS, false);
    expect(offered.some(isXsPreset)).toBe(false);
    // Every block the library had before the imported templates came is still there, in its order.
    expect(offered.map((preset) => preset.key)).toEqual(BLOCK_PRESETS.filter((preset) => !isXsPreset(preset)).map((preset) => preset.key));
  });

  it("adds them on a store that wears one", () => {
    const offered = offeredPresets(LIBRARY_PRESETS, true);
    expect(offered.filter(isXsPreset).length).toBeGreaterThan(22);
    expect(offered).toEqual([...LIBRARY_PRESETS]);
  });
});

describe("a template's bands by what they are for", () => {
  const purposeOf = (type: string) => LIBRARY_PRESETS.filter((preset) => isXsPreset(preset) && preset.elements.includes(type as never)).map((preset) => purposesOf(preset)[0]);

  it("files a contact form and a newsletter under forms and quotes under reviews, not under offers", () => {
    expect(new Set([...purposeOf("xs_contact"), ...purposeOf("xs_newsletter")])).toEqual(new Set(["form"]));
    expect(new Set(purposeOf("xs_quotes"))).toEqual(new Set(["reviews"]));
  });
});
