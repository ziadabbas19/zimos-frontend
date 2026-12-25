import { describe, expect, it } from "vitest";
import type { SavedSectionDto } from "@store-builder/api-client";
import { IconCode } from "@/components/icons";
import { BLOCK_PRESETS, ELEMENT_SPECS, createSection, newHtmlBlockId, sectionElements, type BlockPreset } from "./blocks";
import { duplicateElement, duplicateSection, withOwnHtmlBlocks } from "./canvasTools";
import { instantiateSavedSection } from "./SavedSections";

const HTML_PRESET: BlockPreset = { key: "html", label: "HTML code", description: "", icon: IconCode, group: "basics", elements: ["html_block"] };

describe("html_block", () => {
  it("a new block's name is one the API takes (8–24 lowercase letters or digits), new each time", () => {
    const a = newHtmlBlockId();
    expect(a).toMatch(/^[a-z0-9]{8,24}$/);
    expect(newHtmlBlockId()).not.toBe(a);
  });

  it("a new HTML section names a block of its own, and holds no markup in the tree", () => {
    const one = sectionElements(createSection(HTML_PRESET))[0];
    const two = sectionElements(createSection(HTML_PRESET))[0];
    expect(one.type).toBe("html_block");
    expect(one.props?.blockId).toMatch(/^[a-z0-9]{8,24}$/);
    expect(two.props?.blockId).not.toBe(one.props?.blockId);
    expect(Object.keys(one.props ?? {})).toEqual(["blockId"]);
  });

  it("a copy names a block of its own, and the one it came from", () => {
    const section = createSection(HTML_PRESET);
    const original = sectionElements(section)[0];
    const copied = sectionElements(duplicateElement(section, original.id));
    expect(copied).toHaveLength(2);
    expect(copied[1].props?.blockId).toMatch(/^[a-z0-9]{8,24}$/);
    expect(copied[1].props?.blockId).not.toBe(original.props?.blockId);
    expect(copied[1].props?.copyOf).toBe(original.props?.blockId);
    // The original is left as it was.
    expect(copied[0].props).toEqual(original.props);
  });

  it("a copied section, a copied step's sections included, does the same, and drops the published version", () => {
    const section = createSection(HTML_PRESET);
    const original = sectionElements(section)[0];
    (original.props as Record<string, unknown>).version = "0123456789abcdef";
    const copy = sectionElements(duplicateSection(section))[0];
    expect(copy.props?.copyOf).toBe(original.props?.blockId);
    expect(copy.props?.blockId).not.toBe(original.props?.blockId);
    expect(copy.props?.version).toBeUndefined();
  });

  it("a copied page, and a saved section put on one, do the same; a linked section keeps the library's block", () => {
    const section = createSection(HTML_PRESET);
    const theirs = sectionElements(section)[0].props?.blockId;
    const copied = sectionElements(withOwnHtmlBlocks({ version: 1, sections: [section] }).sections[0])[0];
    expect(copied.props?.blockId).not.toBe(theirs);
    expect(copied.props?.copyOf).toBe(theirs);
    const saved = { id: "s1", name: "Code", tree: section } as unknown as SavedSectionDto;
    expect(sectionElements(instantiateSavedSection(saved, false))[0].props).toMatchObject({ copyOf: theirs });
    expect(sectionElements(instantiateSavedSection(saved, true))[0].props).toEqual({ blockId: theirs });
  });

  it("its code is edited in one field of its own", () => {
    expect(ELEMENT_SPECS.html_block.fields).toEqual([{ key: "blockId", label: "HTML and CSS", kind: "htmlCode" }]);
  });

  it("is not offered while the switch is off", () => {
    expect(BLOCK_PRESETS.some((preset) => preset.elements.includes("html_block"))).toBe(false);
  });
});
