import { describe, expect, it } from "vitest";
import { XS_PRESETS, XS_PRESET_AR } from "../xsBlocks";
import { libraryEntries, lookOf, withStorePictures } from "./kinds";

const preset = (key: string) => {
  const found = XS_PRESETS.find((p) => p.key === key);
  if (!found) throw new Error(key);
  return found;
};

describe("the template bands' names", () => {
  it("say what a band does, with no template number in either language", () => {
    for (const p of XS_PRESETS) {
      expect(p.label).not.toMatch(/\d/);
      expect(XS_PRESET_AR[p.key].label).not.toMatch(/[\d٠-٩]/);
    }
    expect(preset("xs-01-slider").label).toBe("Picture slider");
    expect(preset("xs-24-products").label).toBe("Savings offers");
  });
});

describe("libraryEntries", () => {
  it("shows one card for the designs that do the same job, and loses none", () => {
    const entries = libraryEntries(XS_PRESETS, null);
    const names = entries.map((e) => `${e.preset.elements[0]}|${e.preset.label}`);
    expect(new Set(names).size).toBe(names.length);
    expect(entries.flatMap((e) => e.designs)).toHaveLength(XS_PRESETS.length);
  });

  it("leads a kind with the design of the template the store wears", () => {
    const entry = libraryEntries(XS_PRESETS, "05").find((e) => e.preset.label === "Your products");
    expect(entry && lookOf(entry.preset)).toBe("05");
    expect(entry?.designs[0]).toBe(entry?.preset);
  });
});

describe("withStorePictures", () => {
  const mine = ["https://cdn.test/a.jpg", "https://cdn.test/b.jpg"];

  it("puts the store's pictures where a band shows goods, round again when they run out", () => {
    const before = JSON.stringify(preset("xs-01-banners").content);
    const json = JSON.stringify(withStorePictures(preset("xs-01-banners"), mine).content);
    expect(json).not.toContain("/xs/01/");
    expect(json).toContain("a.jpg");
    expect(json).toContain("b.jpg");
    expect(JSON.stringify(preset("xs-01-banners").content)).toBe(before);
  });

  it("leaves a wide ground, a logo row and a store with no pictures alone", () => {
    for (const key of ["xs-01-slider", "xs-16-gallery"]) expect(withStorePictures(preset(key), mine)).toBe(preset(key));
    expect(withStorePictures(preset("xs-01-banners"), [])).toBe(preset("xs-01-banners"));
  });
});
