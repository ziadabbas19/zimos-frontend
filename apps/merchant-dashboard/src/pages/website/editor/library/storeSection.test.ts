import { describe, expect, it } from "vitest";
import { BLOCK_PRESETS, presetByKey, sectionElements } from "../blocks";
import { lookOf } from "./kinds";
import { createStoreSection, sectionToAdd } from "./storeSection";

describe("a section from the library", () => {
  const band = BLOCK_PRESETS.find((preset) => lookOf(preset) === "24" && JSON.stringify(preset).includes("Everything your baby needs"));

  it("comes in the store's language, whatever the dashboard's is", async () => {
    expect(band).toBeTruthy();
    expect(JSON.stringify(await createStoreSection(band!, "ar"))).not.toContain("Everything your baby needs");
    expect(JSON.stringify(await createStoreSection(band!, "en"))).toContain("Everything your baby needs");
  });

  it("shows a reels band with its sample videos, and adds it without them", async () => {
    const reels = BLOCK_PRESETS.find((preset) => preset.elements.includes("xs_reels"))!;
    const itemsOf = (section: Awaited<ReturnType<typeof sectionToAdd>>) => sectionElements(section).find((e) => e.type === "xs_reels")?.props?.items;
    expect(itemsOf(await createStoreSection(reels, "ar"))).not.toHaveLength(0);
    expect(itemsOf(await sectionToAdd(reels, "ar"))).toEqual([]);
  });

  it("adds a plain section as it is", async () => {
    expect((await createStoreSection(presetByKey("heading"), "ar")).rows).toHaveLength(1);
  });
});
