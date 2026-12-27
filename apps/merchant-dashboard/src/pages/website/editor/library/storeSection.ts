import type { PageSection } from "@store-builder/api-client";
import { demoWordsTo, inArabic, loadDemoWords, type DemoLanguage } from "../../templates/xs/demoWords";
import { createSection, sectionElements, setElementProp, type BlockPreset } from "../blocks";
import { dropStoreWords } from "../presetCopy";
import { lookOf } from "./kinds";

/**
 * `preset` as a section with its sample words in the store's language, which
 * is what shoppers read; the dashboard's own language can be the other one.
 * A template's band is written in English and has its Arabic beside it
 * (templates/xs/ar); without that file it is added as it was written.
 */
export async function createStoreSection(preset: BlockPreset, language: DemoLanguage): Promise<PageSection> {
  const section = createSection(preset, language);
  for (const element of sectionElements(section)) if (element.type === "xs_products") dropStoreWords(element.props as Record<string, unknown>);
  const look = lookOf(preset);
  const words = look ? await loadDemoWords(look).catch(() => null) : null;
  return words ? inArabic(section, demoWordsTo(words, language)) : section;
}

/**
 * The section as it is put on the merchant's page. The sample videos of a reels
 * band show another store's products being used: they are for the library's
 * preview only, and the band is added empty for the merchant's own.
 */
export async function sectionToAdd(preset: BlockPreset, language: DemoLanguage): Promise<PageSection> {
  const section = await createStoreSection(preset, language);
  return sectionElements(section)
    .filter((element) => element.type === "xs_reels")
    .reduce((next, element) => setElementProp(next, element, "items", []), section);
}
