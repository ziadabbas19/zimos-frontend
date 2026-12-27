import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { PageSection, PageTree } from "@store-builder/api-client";
import { pageStyleSheet } from "./elementStyle";
import { shownSections } from "./PageRenderer";
import { XsSlider, type XsSlide } from "./xs/XsSlider";

// What a merchant sets on a template's band, against what its look draws.

vi.mock("@/components/StoreRoute", () => ({ StoreLink: ({ children }: { children?: React.ReactNode }) => <a>{children}</a> }));

const element = (id: string, style?: object) => ({ id, type: "xs_video", props: {}, ...(style ? { settings: { style } } : {}) });
const section = (id: string, ...elements: object[]) => ({ id, type: "section", rows: [{ id: `${id}r`, type: "row", columns: [{ id: `${id}c`, type: "column", span: 12, elements }] }] }) as unknown as PageSection;
const ids = (sections: PageSection[]) => sections.map((s) => [s.id, ...s.rows.flatMap((r) => r.columns.flatMap((c) => (c.elements ?? []).map((e) => e.id)))].join(" "));

describe("what a hidden element costs a shopper", () => {
  it("is nothing when it is hidden everywhere, its section included", () => {
    const hidden = { base: { hidden: true } };
    expect(ids(shownSections([section("a", element("1", hidden)), section("b", element("2", hidden), element("3"))]))).toEqual(["b 3"]);
  });

  it("stays in the page when some screen shows it", () => {
    const page = [section("a", element("1", { base: { hidden: true }, mobile: { hidden: false } })), section("b", element("2", { mobile: { hidden: true } }))];
    expect(ids(shownSections(page))).toEqual(["a 1", "b 2"]);
  });
});

describe("the text colour and the words on buttons", () => {
  const css = (style: object) => pageStyleSheet({ sections: [section("a", element("1", { base: style }))] } as unknown as PageTree);

  it("leaves a template band's buttons to their own colour", () => {
    document.head.innerHTML = `<style>${css({ color: "#112233" })}</style>`;
    document.body.innerHTML = '<div data-zs="1"><p>Text</p><a class="xs-slider__button"><span>Shop</span></a></div>';
    expect(getComputedStyle(document.querySelector("p")!).color).toBe("rgb(17, 34, 51)");
    expect(css({ color: "#112233" })).toContain(":not(.xs-btn,");
    expect(css({ color: "#112233" })).not.toMatch(/:is\(\.xs-btn[^)]*\)\{color/);
  });

  it("colours them when asked, alone", () => {
    expect(css({ buttonColor: "#445566" })).toMatch(/^\[data-zs="1"\]\{\}\[data-zs="1"\] :is\(\.xs-btn,.*\{color:#445566!important\}$/);
    expect(css({ buttonColor: "red;}" })).toBe("");
  });
});

describe("the slider's layout", () => {
  const slide = (key: string): XsSlide => ({ key, image: "https://cdn.example.com/a.jpg", eyebrow: "", heading: "Hi", text: "", buttonLabel: "", buttonHref: null });
  const draw = (count: number, more: object = {}) =>
    renderToStaticMarkup(<XsSlider look="24" slides={Array.from({ length: count }, (_, i) => slide(String(i)))} autoplay={false} seconds={6} prevLabel="" nextLabel="" openLabel="" dotLabel="{n}" {...more} />);

  it("is the opening one for several slides, the banner for one, or the one chosen", () => {
    expect(draw(2)).toContain("data-hero");
    expect(draw(1)).not.toContain("data-hero");
    expect(draw(1, { hero: true })).toContain("data-hero");
    expect(draw(2, { hero: false })).not.toContain("data-hero");
    expect(draw(1, { phoneText: "bottom" })).toContain('data-phone-text="bottom"');
    // The veil a look lays over its pictures goes when the merchant takes it off.
    expect(draw(1)).not.toContain("data-clear");
    expect(draw(1, { clear: true })).toContain("data-clear");
    expect(readFileSync(resolve(__dirname, "../../app/xs-sections.css"), "utf8")).toMatch(/\.xs-slider\[data-clear\] \.xs-slider__slide::before,\s*\.xs-slider\[data-clear\] \.xs-slider__slide::after \{\s*display: none !important/);
  });

  it("gives way to the merchant's heading colour and the space above it", () => {
    const shell = readFileSync(resolve(__dirname, "../../app/xs-shell.css"), "utf8");
    expect(shell).toMatch(/\[data-own-heading\] > \.xs-slider \.xs-slider__heading,[^{]*\{\s*color: var\(--xs-own-heading\) !important/);
    // Room around the band, not inside it: its pictures are laid over the padding.
    expect(shell).toMatch(/\[data-own-padtop\] > \.xs-slider \{\s*margin-top: var\(--xs-own-pad-top\) !important;\s*padding-top: 0 !important/);
    expect(readFileSync(resolve(__dirname, "../../app/xs-look-24.css"), "utf8")).not.toContain(":has(> .xs-slider__slide");
  });
});
