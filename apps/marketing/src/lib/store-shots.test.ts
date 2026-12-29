import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { XS_CREDITS } from "../../../storefront/src/lib/xsShell";
import { getHome } from "@/content/home";
import { locales } from "@/i18n/config";
import {
  GALLERY,
  GALLERY_FIRST,
  GALLERY_LOOKS,
  HERO_STORES,
  HERO_WALL,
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
 * own — and 07 and 11, whose pictures' licence is unclear, are shown nowhere
 * (the owner, 2026-10-23).
 */
const IMPORTED = GALLERY_LOOKS.filter((look) => !OWN_LOOKS.includes(look));
/** A merchant's store wears another look's header and footer: that look's credit is its own. */
const wornBy = (look: string) => ({ "25": "23", "26": "15" })[look] ?? look;
const WITHHELD = ["07", "11"];
const PUBLIC = join(dirname(fileURLToPath(import.meta.url)), "../../public");

describe("the gallery's stores", () => {
  it("are many, each once, each of a known kind", () => {
    expect(GALLERY.length).toBeGreaterThan(GALLERY_FIRST);
    expect(new Set(GALLERY_LOOKS).size).toBe(GALLERY.length);
    for (const { look, kind } of GALLERY) expect(STORE_KINDS, `look ${look}`).toContain(kind);
  });

  it("open on four kinds, one of each, the merchants' own stores second and third", () => {
    expect(new Set(GALLERY.slice(0, 4).map((store) => store.kind)).size).toBe(4);
    expect(GALLERY_LOOKS.slice(1, 3)).toEqual(Object.keys(LIVE_STORES));
  });

  it("stand behind the opening's words as templates alone, no merchant's store among them", () => {
    for (const column of HERO_WALL) {
      expect(new Set(column).size).toBe(column.length);
      for (const look of column) {
        expect(GALLERY_LOOKS, look).toContain(look);
        expect(LIVE_STORES[look], look).toBeUndefined();
      }
    }
  });

  it("have, of each merchant's own, the live page on its card and its own address", () => {
    for (const [look, { id, host }] of Object.entries(LIVE_STORES)) {
      expect(host).toMatch(/^[a-z0-9.-]+$/);
      expect(cardShot(look, "ar", "desk")).toBe(`/stores/live/${id}-desk.webp`);
    }
  });

  it("each have their four pictures on disk, in both languages", () => {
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

  it("open the page with men's fashion, the café and the two merchants' stores, every picture on disk", () => {
    expect(HERO_STORES.slice(0, 4).map(({ look }) => look)).toEqual(["05", "19", "26", "25"]);
    for (const { look } of HERO_STORES)
      for (const locale of locales)
        for (const shot of ["desk", "large", "phone"] as const) {
          const src = heroShot(look, locale, shot);
          expect(existsSync(join(PUBLIC, src)), src).toBe(true);
        }
  });

  it("each have a name, and every kind a name, in both languages", () => {
    for (const locale of locales) {
      const { names, kinds } = getHome(locale).templates;
      for (const look of GALLERY_LOOKS) expect(names[look], `${locale} ${look}`).toBeTruthy();
      for (const kind of ["all", ...STORE_KINDS] as const) expect(kinds[kind], `${locale} ${kind}`).toBeTruthy();
    }
  });

  it("show neither 07 nor 11", () => {
    for (const look of WITHHELD) {
      expect(GALLERY_LOOKS, `look ${look}`).not.toContain(look);
      expect(SHOT_CREDITS[look], `look ${look}`).toBeUndefined();
    }
  });
});

describe("store shot credits", () => {
  it("cover every imported look shown, and nothing else", () => {
    expect(Object.keys(SHOT_CREDITS).sort()).toEqual([...IMPORTED].sort());
  });

  it("counts as ZIMOS's own only the designs the storefront asks no credit for", () => {
    expect(OWN_LOOKS.length).toBeGreaterThan(0);
    for (const look of OWN_LOOKS) {
      expect(XS_CREDITS[wornBy(look)], `look ${look}`).toBeNull();
      expect(SHOT_CREDITS[look], `look ${look}`).toBeUndefined();
    }
  });

  it("matches the storefront's credit for each look", () => {
    for (const [look, credit] of Object.entries(SHOT_CREDITS)) {
      const { name, author, href, licence } = credit;
      expect({ name, author, href, licence }, `look ${look}`).toEqual(XS_CREDITS[wornBy(look)]);
    }
  });

  it("links only the Creative Commons licences, to their own deed", () => {
    for (const { licence, licenceHref } of Object.values(SHOT_CREDITS)) {
      const cc = /^CC BY (\d\.\d)$/.exec(licence);
      expect(licenceHref).toBe(cc ? `https://creativecommons.org/licenses/by/${cc[1]}/` : undefined);
    }
  });
});
