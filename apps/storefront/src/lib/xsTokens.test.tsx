// @vitest-environment node
import { describe, expect, it } from "vitest";
import { FACES, readXsTokens, xsTokenCss, xsTokenLooks } from "./xsTokens";
import { XS_READABLE } from "./xsReadable";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("xsTokens: easier-to-read text", () => {
  it("darkens a template's too-light text colours just enough, on request, for the look the store wears", () => {
    expect(xsTokenCss(readXsTokens({ readable: true }), "05")).toContain(`--xs-muted:${XS_READABLE["05"]["--xs-muted"]}`);
    expect(xsTokenCss(readXsTokens({ readable: true }), "02")).toBe("");
    expect(xsTokenCss(readXsTokens({}), "05")).toBe("");
  });

  it("gives shades of body and muted text that read at 4.5:1 or better on white", () => {
    for (const [look, shades] of Object.entries(XS_READABLE)) {
      for (const [name, shade] of Object.entries(shades)) {
        if (name === "--xs-footer-ink") continue;
        expect([look, name, (1 + 0.05) / (luminance(shade) + 0.05) >= 4.5]).toEqual([look, name, true]);
      }
    }
  });
});

describe("xsTokens: the page's own colour", () => {
  it("paints the store's pages and the worn look's bands, with panels and lines shaded from it", () => {
    const css = xsTokenCss(readXsTokens({ ground: "#FFFFFF" }), "23");
    expect(css).toContain("--xs-ground:#ffffff");
    expect(css).toContain("--color-paper:var(--xs-ground)");
    expect(css).toContain('[data-xs-look="23"]{');
    // The panels' shade wins over the one a look makes of the brand's colour; the ground stays under a band's own.
    expect(css).toContain('.brand-theme[data-xs-shell]:not([data-color-mode="dark"]) [data-xs-look="23"]{--xs-tint:');
    expect(css).toContain(':where(.brand-theme[data-xs-shell]:not([data-color-mode="dark"])) [data-xs-look="23"]{--xs-ground:#ffffff}');
    // Not every band: one of another look keeps the ground its words were drawn for.
    expect(css).not.toMatch(/\[data-xs-look\]\{--xs-ground/);
  });

  it("leaves dark mode, and a template drawn on a dark ground, as they are", () => {
    expect(xsTokenCss(readXsTokens({ ground: "#ffffff" }), "23").match(/\{/g)).toHaveLength(3);
    for (const rule of xsTokenCss(readXsTokens({ ground: "#ffffff" }), "23").split("}").filter(Boolean)) {
      expect(rule).toContain(':not([data-color-mode="dark"])');
    }
    expect(xsTokenCss(readXsTokens({ ground: "#ffffff" }), "19")).toBe("");
    expect(xsTokenCss(readXsTokens({ ground: "#ffffff" }), "22")).toBe("");
  });

  it("keeps the template's own for what is no colour, or too dark for the template's words", () => {
    for (const ground of ["white", "#fff", "#1d1b18", "#6b1229", "#ffffff;}body{display:none", 7, null]) expect(readXsTokens({ ground })).toEqual({});
    expect(readXsTokens({ ground: "#F5F1EA" })).toEqual({ ground: "#f5f1ea" });
  });
});

describe("xsTokens: a store's Template look", () => {
  it("keeps the template's own when nothing (or nothing sound) was chosen", () => {
    expect(readXsTokens(undefined)).toEqual({});
    expect(readXsTokens({ display: "comic-sans", radius: 99, scale: 300, space: -1 })).toEqual({});
    // 100% is the template's size and spacing: nothing to write.
    expect(readXsTokens({ scale: 100, space: 100 })).toEqual({});
    expect(xsTokenCss({})).toBe("");
  });

  it("writes the chosen faces as the look's own tokens, at the look's specificity, after it", () => {
    const css = xsTokenCss(readXsTokens({ display: "cookie", sans: "marcellus" }));
    expect(css).toContain(`--xs-display:${FACES.cookie.stack}`);
    expect(css).toContain(`--xs-sans:${FACES.marcellus.stack}`);
    expect(css.startsWith(".brand-theme[data-xs-shell],:where(.brand-theme[data-xs-shell]) [data-xs-look]{")).toBe(true);
  });

  it("pairs every Latin face with an Arabic one, and names a look that carries both", () => {
    for (const face of Object.values(FACES)) {
      // A Latin face may be followed by its sized fallbacks (app/xs-fonts.css), named after it.
      expect(face.stack).toMatch(/^"([^"]+)", (?:"\1 Fallback", "\1 Fallback Android", )?"XS Ar [^"]+", (sans-)?serif$/);
      expect(face.via).toMatch(/^\d\d$/);
    }
    expect(xsTokenLooks({ display: "cookie", sans: "marcellus" })).toEqual(["18", "03"]);
    expect(xsTokenLooks({ display: "poppins", sans: "playfair" })).toEqual(["01"]);
  });

  it("rounds the buttons, sizes the words and spaces the sections", () => {
    const css = xsTokenCss(readXsTokens({ radius: 24, scale: 115, space: 60 }));
    expect(css).toContain("--xs-btn-radius:24px");
    expect(css).toContain("border-radius:24px!important");
    expect(css).toContain("zoom:1.15");
    expect(css).toContain("--xs-space:0.6");
  });
});
