import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { READY_LOOKS } from "@/pages/funnels/starterNames";
import { STARTER_TEMPLATE_IDS, starterPlan } from "@/pages/funnels/funnelAdapter";
import { BLOCK_PRESETS } from "../blocks";
import { NO_PICTURE, sectionPicture } from "./sectionPictures";

const PUBLIC = resolve(__dirname, "../../../../../public");

/** The library's pictures and the ready funnels': every card that promises one has it, in both languages. */
describe("the library's pictures", () => {
  for (const language of ["ar", "en"] as const) {
    it(`has a picture in ${language} for every section but the ones that keep their drawing`, () => {
      const missing = BLOCK_PRESETS.map((preset) => sectionPicture(preset.key, language)).filter((src) => src !== null && !existsSync(`${PUBLIC}${src}`));
      expect(missing).toEqual([]);
    });

    it(`has a picture in ${language} of every ready funnel's first page`, () => {
      const missing = STARTER_TEMPLATE_IDS.filter((id) => id !== "blank" && !existsSync(`${PUBLIC}/sections/funnels/${language}/${id}.webp`));
      expect(missing).toEqual([]);
    });

    it(`keeps no picture in ${language} of a section that is gone`, () => {
      const keys = new Set(BLOCK_PRESETS.map((preset) => preset.key));
      expect(readdirSync(`${PUBLIC}/sections/${language}`).filter((file) => !keys.has(file.replace(".webp", "")))).toEqual([]);
    });
  }

  it("names only sections that exist among the ones without a picture", () => {
    // "html" is there only while its switch is on (lib/features HTML_BLOCKS_ENABLED).
    const keys = new Set(["html", ...BLOCK_PRESETS.map((preset) => preset.key)]);
    expect([...NO_PICTURE].filter((key) => !keys.has(key))).toEqual([]);
  });

  it("offers inside a page only the ready pages a landing step can hold", () => {
    for (const id of READY_LOOKS) expect(["landing", "sales"]).toContain(starterPlan(id, "ar").steps[0].type);
  });
});
