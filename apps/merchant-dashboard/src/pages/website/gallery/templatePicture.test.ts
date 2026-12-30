import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildXsTemplates, offeredXsTemplates } from "../templates/xs/xsTemplates";
import { templatePicture } from "./templatePicture";

describe("a template's picture", () => {
  it("is there for every template the console is given, on a computer and on a phone", () => {
    for (const template of offeredXsTemplates(buildXsTemplates())) {
      expect(templatePicture(template, true)).toBe(`/stores/templates/${template.key}-desk.webp`);
      expect(templatePicture(template, false)).toBe(`/stores/templates/${template.key}-phone.webp`);
      for (const wide of [true, false]) {
        const file = `public${templatePicture(template, wide)}`;
        expect(existsSync(resolve(file)), file).toBe(true);
      }
    }
  });

  it("is not made up for a template that is not one of them", () => {
    expect(templatePicture({ name: "XS 01", tags: [], rtl: false }, true)).toBeNull();
    expect(templatePicture({ name: "Summer sale", tags: ["xs"], rtl: false }, true)).toBeNull();
  });
});
