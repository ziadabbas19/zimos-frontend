import { describe, expect, it } from "vitest";
import { IconCode } from "@/components/icons";
import { BLOCK_PRESETS, ELEMENT_SPECS, createSection, newHtmlBlockId, sectionElements, type BlockPreset } from "./blocks";
import { duplicateElement } from "./canvasTools";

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

  it("a copy names the same block", () => {
    const section = createSection(HTML_PRESET);
    const original = sectionElements(section)[0];
    const copied = sectionElements(duplicateElement(section, original.id));
    expect(copied).toHaveLength(2);
    expect(copied[1].props?.blockId).toBe(original.props?.blockId);
  });

  it("its code is edited in one field of its own", () => {
    expect(ELEMENT_SPECS.html_block.fields).toEqual([{ key: "blockId", label: "HTML and CSS", kind: "htmlCode" }]);
  });

  it("is not offered while the switch is off", () => {
    expect(BLOCK_PRESETS.some((preset) => preset.elements.includes("html_block"))).toBe(false);
  });
});
