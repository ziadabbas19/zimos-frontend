import { describe, expect, it } from "vitest";
import { BLOCK_PRESETS, presetByKey } from "../blocks";
import { lookOf } from "./kinds";
import { createStoreSection } from "./storeSection";

describe("a section from the library", () => {
  const band = BLOCK_PRESETS.find((preset) => lookOf(preset) === "24" && JSON.stringify(preset).includes("Everything your baby needs"));

  it("comes in the store's language, whatever the dashboard's is", async () => {
    expect(band).toBeTruthy();
    expect(JSON.stringify(await createStoreSection(band!, "ar"))).not.toContain("Everything your baby needs");
    expect(JSON.stringify(await createStoreSection(band!, "en"))).toContain("Everything your baby needs");
  });

  it("adds a plain section as it is", async () => {
    expect((await createStoreSection(presetByKey("heading"), "ar")).rows).toHaveLength(1);
  });
});
