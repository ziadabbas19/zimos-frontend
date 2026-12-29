import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * The rules the site's motion and its tokens stand on, read from the
 * stylesheets themselves: app/globals.css (the tokens), app/landing.css (the
 * kit every page shares), app/home.css, app/order-money.css, app/plans.css and the features
 * page's own.
 */

// A path, not a URL: under jsdom `URL` is jsdom's, which node:fs does not take.
const here = dirname(fileURLToPath(import.meta.url));
const raw = (file: string) => readFileSync(join(here, file), "utf8").replace(/\r\n/g, "\n");
const read = (file: string) => raw(file).replace(/\/\*[\s\S]*?\*\//g, "");

const FILES = ["globals.css", "landing.css", "home.css", "order-money.css", "plans.css", "[locale]/features/features.css"] as const;
const sheets = Object.fromEntries(FILES.map((file) => [file, read(file)])) as Record<(typeof FILES)[number], string>;

/** What the at-rule blocks whose head matches hold, end to end, and the text left without them. */
function split(text: string, head: RegExp) {
  let inside = "";
  let outside = "";
  let from = 0;
  for (const match of text.matchAll(new RegExp(head, "g"))) {
    if (match.index < from) continue;
    outside += text.slice(from, match.index);
    let depth = 0;
    const open = text.indexOf("{", match.index);
    for (let i = open; i < text.length; i += 1) {
      if (text[i] === "{") depth += 1;
      else if (text[i] === "}" && (depth -= 1) === 0) {
        inside += text.slice(open + 1, i);
        from = i + 1;
        break;
      }
    }
  }
  return { inside, outside: outside + text.slice(from) };
}

/** Every selector's declarations put together, wherever in the sheet they are. */
const body = (text: string, selector: string) =>
  [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, selectors]) => selectors.split(";").pop()!.split(",").some((one) => one.trim().replace(/\s+/g, " ") === selector))
    .map(([, , declarations]) => declarations)
    .join("");

const MOTION_OK = /@media \(prefers-reduced-motion: no-preference\)/;

describe("motion", () => {
  it.each(FILES)("runs no animation without end but the opening's wall of stores (%s)", (file) => {
    const others = sheets[file].replace(/animation: zm-drift [^;]*;/, "");
    expect(others).not.toMatch(/animation[^;]*\binfinite\b|animation-iteration-count/);
  });

  it.each(FILES)("arrives only for someone who has not asked for less of it (%s)", (file) => {
    const { outside } = split(sheets[file], MOTION_OK);
    expect(outside).not.toMatch(/@keyframes|(^|[;{\s])(animation(-[a-z]+)?|scroll-behavior):/);
    // A change of place or size is only ever a small one outside it: an arrow, a knob, a lift.
    expect(outside).not.toMatch(/transition:[^;]*var\(--d-enter\)[^;]*transform|transition:\s*transform var\(--d-enter\)/);
  });

  it.each(FILES)("animates only transform, opacity and the light along a line (%s)", (file) => {
    const frames = [...sheets[file].matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)];
    const other = frames.flatMap(([, name, steps]) =>
      [...steps.matchAll(/([a-z-]+)\s*:/g)]
        .map((m) => m[1])
        .filter((property) => !["transform", "opacity", "translate", "rotate", "scale", "stroke-dashoffset"].includes(property))
        .map((property) => `${name}: ${property}`),
    );
    expect(other).toEqual([]);
  });

  it("takes its lengths and its curve from the tokens", () => {
    for (const file of FILES.slice(1)) {
      const loose = [...sheets[file].matchAll(/transition(?:-duration)?:([^;]*)/g)].map((m) => m[1]).filter((value) => /\d(ms|s)\b/.test(value.replace(/\b0s\b/g, "")));
      expect(loose, file).toEqual([]);
    }
  });
});

describe("the tokens (globals.css)", () => {
  const tokens = sheets["globals.css"];
  const block = (selector: string) => Object.fromEntries([...body(tokens, selector).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const light = block(":root");
  const dark = { ...light, ...block(".dark") };

  /** WCAG's contrast of two hex colours. */
  const contrast = (a: string, b: string) => {
    const luminance = (hex: string) => {
      const [r, g, b_] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b_;
    };
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  it.each([
    ["light", light],
    ["dark", dark],
  ])("hold their contrast: words at 4.5:1 on every ground, a control's edge at 3:1 (%s)", (_, theme) => {
    for (const ground of ["--color-paper", "--color-paper-raised", "--color-sunken"]) {
      for (const ink of ["--color-ink", "--color-ink-soft", "--color-primary", "--color-success"]) {
        expect(contrast(theme[ink], theme[ground]), `${ink} on ${ground}`).toBeGreaterThanOrEqual(4.5);
      }
      expect(contrast(theme["--color-line-strong"], theme[ground]), `an edge on ${ground}`).toBeGreaterThanOrEqual(3);
    }
    for (const ground of ["--color-brand", "--color-brand-press", "--color-device"]) expect(contrast("#ffffff", theme[ground]), `white on ${ground}`).toBeGreaterThanOrEqual(4.5);
    for (const tone of ["success", "accent"]) expect(contrast(theme[tone === "accent" ? "--color-accent-dark" : "--color-success"], theme[`--color-${tone}-soft`]), `${tone} on its own ground`).toBeGreaterThanOrEqual(4.5);
    for (const ink of ["--night-text", "--night-quiet", "--night-blue"]) expect(contrast(theme[ink], theme["--color-night"]), `${ink} on night`).toBeGreaterThanOrEqual(4.5);
    for (const bar of ["--night-bar", "--night-off"]) expect(contrast(theme[bar], theme["--color-night"]), `${bar} on night`).toBeGreaterThanOrEqual(3);
  });

  it("are the only place a stylesheet of the site takes a colour of the page from", () => {
    // White is written on a blue ground; every other colour has a name.
    const own = ["landing.css", "home.css", "order-money.css", "plans.css", "[locale]/features/features.css"] as const;
    for (const file of own) {
      const fixed = [...sheets[file].matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toLowerCase()).filter((hex) => !["#fff", "#ffffff", "#000"].includes(hex));
      expect(fixed, file).toEqual([]);
    }
  });
});

describe("a finger's reach", () => {
  it.each([
    ["landing.css", ".lz-btn", 3.25],
    ["landing.css", ".lz-btn--sm", 2.75],
    ["landing.css", ".lz-link", 2.75],
    ["plans.css", ".zp-cycle label", 2.75],
    ["[locale]/features/features.css", ".ft-bar__jump select", 2.75],
  ] as const)("%s %s is at least 44px tall", (file, selector, rem) => {
    const height = /min-block-size:\s*([\d.]+)rem/.exec(body(sheets[file], selector))?.[1];
    expect(Number(height)).toBeGreaterThanOrEqual(rem);
    expect(Number(height) * 16).toBeGreaterThanOrEqual(44);
  });

  it("and a form control writes at 16px or more, so a phone does not zoom in on it", () => {
    expect(body(sheets["[locale]/features/features.css"], ".ft-bar__search input")).toMatch(/font:\s*inherit/);
    expect(body(sheets["globals.css"], ":root")).toMatch(/--t-md:\s*1rem/);
  });
});

describe("the plans' stylesheet", () => {
  it("is loaded by the home page after its own, and by the pricing page", () => {
    const home = raw("[locale]/page.tsx");
    expect(home.indexOf('import "../plans.css"')).toBeGreaterThan(home.indexOf('import "../home.css"'));
    expect(raw("[locale]/pricing/page.tsx")).toContain('import "../../plans.css"');
  });
});
