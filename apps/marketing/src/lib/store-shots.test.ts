import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { XS_CREDITS } from "../../../storefront/src/lib/xsShell";
import { getDictionary } from "@/i18n/dictionaries";
import { locales } from "@/i18n/config";
import {
  GALLERY,
  GALLERY_FIRST,
  GALLERY_LOOKS,
  HERO_LOOKS,
  HERO_PHONES,
  LIVE_STORES,
  OWN_LOOKS,
  SHOT_CREDITS,
  STORE_KINDS,
  cardShot,
  galleryShot,
  heroShot,
} from "./store-shots";

/**
 * A store on the site is one of the library's imported designs, whose licence
 * asks for a credit, or one of ZIMOS's own (OWN_LOOKS), which asks for none;
 * the credits page writes SHOT_CREDITS, copied from the storefront's
 * XS_CREDITS, for the imported ones. So every look shown anywhere on the
 * page must be one of the gallery's, with its credit unless it is ZIMOS's
 * own or a merchant's (LIVE_STORES) — and 07 and 11, whose pictures' licence is unclear, are shown nowhere
 * (the owner, 2026-10-23).
 */
const ELSEWHERE = [...HERO_LOOKS, ...HERO_PHONES];
const IMPORTED = GALLERY_LOOKS.filter((look) => !OWN_LOOKS.includes(look) && !LIVE_STORES[look]);
const WITHHELD = ["07", "11"];
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../../public");

describe("the gallery's stores", () => {
  it("are many, each once, each of a known kind", () => {
    expect(GALLERY.length).toBeGreaterThan(GALLERY_FIRST);
    expect(new Set(GALLERY_LOOKS).size).toBe(GALLERY.length);
    for (const { look, kind } of GALLERY) expect(STORE_KINDS, `look ${look}`).toContain(kind);
  });

  it("open on six of more than one kind, the merchants' own stores among them", () => {
    const first = GALLERY.slice(0, GALLERY_FIRST);
    for (const look of Object.keys(LIVE_STORES)) expect(first.map((store) => store.look)).toContain(look);
    expect(new Set(first.map((store) => store.kind)).size).toBeGreaterThanOrEqual(4);
  });

  it("each have their pictures on disk, in both languages", () => {
    for (const look of GALLERY_LOOKS) {
      for (const locale of locales) {
        for (const device of ["desk", "phone"] as const) {
          for (const src of [cardShot(look, locale, device), galleryShot(look, locale, device, "full")]) {
            expect(existsSync(join(PUBLIC, src)), src).toBe(true);
          }
        }
      }
    }
  });

  it("each have a name, and every kind a name, in both languages", () => {
    for (const locale of locales) {
      const { names, kinds } = getDictionary(locale).templates;
      for (const look of GALLERY_LOOKS) expect(names[look], `${locale} ${look}`).toBeTruthy();
      for (const kind of ["all", ...STORE_KINDS] as const) expect(kinds[kind], `${locale} ${kind}`).toBeTruthy();
    }
  });

  it("show neither 07 nor 11", () => {
    for (const look of WITHHELD) {
      expect(GALLERY_LOOKS, `look ${look}`).not.toContain(look);
      expect(ELSEWHERE, `look ${look}`).not.toContain(look);
      expect(SHOT_CREDITS[look], `look ${look}`).toBeUndefined();
    }
  });
});

describe("the hero's stores", () => {
  it("are three on the laptop and one on each phone, no store twice", () => {
    expect(HERO_LOOKS).toHaveLength(3);
    expect(HERO_PHONES).toHaveLength(2);
    expect(new Set(ELSEWHERE).size).toBe(ELSEWHERE.length);
  });

  it("have their pictures on disk, in both languages and both widths", () => {
    for (const locale of locales) {
      const pictures = [
        ...HERO_LOOKS.flatMap((look) => heroShot(look, locale).srcSet.split(", ").map((part) => part.split(" ")[0])),
        ...HERO_PHONES.map((look) => cardShot(look, locale, "phone")),
        ...Object.keys(LIVE_STORES).map((look) => cardShot(look, locale, "desk")),
      ];
      for (const src of pictures) expect(existsSync(join(PUBLIC, src)), src).toBe(true);
    }
  });

  it("are gallery stores", () => {
    for (const look of ELSEWHERE) expect(GALLERY_LOOKS, `look ${look}`).toContain(look);
  });
});

describe("store shot credits", () => {
  it("cover the design a merchant's store is dressed in: Khatab's is 15's", () => {
    expect(SHOT_CREDITS["15"].name).toBe("Electro");
    expect(GALLERY_LOOKS).toContain("15");
  });

  it("cover every imported look shown, and nothing else", () => {
    expect(Object.keys(SHOT_CREDITS).sort()).toEqual([...IMPORTED].sort());
  });

  it("counts as ZIMOS's own only the designs the storefront asks no credit for", () => {
    expect(OWN_LOOKS.length).toBeGreaterThan(0);
    for (const look of OWN_LOOKS) {
      expect(XS_CREDITS[look], `look ${look}`).toBeNull();
      expect(SHOT_CREDITS[look], `look ${look}`).toBeUndefined();
    }
  });

  it("matches the storefront's credit for each look", () => {
    for (const [look, credit] of Object.entries(SHOT_CREDITS)) {
      const { name, author, href, licence } = credit;
      expect({ name, author, href, licence }, `look ${look}`).toEqual(XS_CREDITS[look]);
    }
  });

  it("links only the Creative Commons licences, to their own deed", () => {
    for (const { licence, licenceHref } of Object.values(SHOT_CREDITS)) {
      const cc = /^CC BY (\d\.\d)$/.exec(licence);
      expect(licenceHref).toBe(cc ? `https://creativecommons.org/licenses/by/${cc[1]}/` : undefined);
    }
  });
});
