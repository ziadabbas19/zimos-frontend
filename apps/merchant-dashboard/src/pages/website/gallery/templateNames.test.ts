import { describe, expect, it } from "vitest";
import { normalizeSearch } from "../templateGallery";
import { buildXsTemplates } from "../templates/xs/xsTemplates";
import { templateName, templateNamed } from "./templateNames";

const ours = buildXsTemplates();

describe("a template's name in the gallery", () => {
  it("is a name in English and not a file number, for every template of ours", () => {
    for (const template of ours) expect(templateName(template), template.key).toMatch(/^[A-Z][a-z]+( (& )?[A-Z][a-z]+)*$/);
  });

  it("is one per design: its English and Arabic copies share it, and no other template has it", () => {
    const designs = new Map<string, Set<string>>();
    for (const template of ours) {
      const name = templateName(template);
      designs.set(name, (designs.get(name) ?? new Set()).add(template.key.replace(/-ar$/, "")));
    }
    for (const [name, keys] of designs) expect([...keys], name).toHaveLength(1);
  });

  it("is the console's for any other template, even one called the same", () => {
    expect(templateName({ name: "Summer sale", tags: ["xs"] })).toBe("Summer sale");
    expect(templateName({ name: "XS 05", tags: [] })).toBe("XS 05");
  });

  it("is found by the name shown and by its old one", () => {
    const template = { name: "XS 08 عربي", tags: ["xs", "ar"] };
    for (const query of ["sneak", "XS 08"]) expect(templateNamed(template, normalizeSearch(query)), query).toBe(true);
    expect(templateNamed(template, normalizeSearch("Grocery"))).toBe(false);
  });
});
