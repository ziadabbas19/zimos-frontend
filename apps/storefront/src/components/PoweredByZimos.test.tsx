import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { groundLuminance } from "@/lib/logoGround";
import { PoweredByZimos } from "./PoweredByZimos";

/* ZIMOS's logo at the foot of a store: the official export made for the ground it stands on, whatever painted it. */

const surface = () => document.querySelector(".zimos-logo")!.getAttribute("data-surface");
const on = (background?: string) => render(<footer style={{ background }}><div><PoweredByZimos label="Powered by" /></div></footer>);

afterEach(cleanup);

describe("the logo in a store's footer", () => {
  it("is the white wordmark on a dark footer and the navy one on a light one", () => {
    // Looks 23, 07 and 24, then a merchant's yellow.
    for (const [ground, expected] of [["#1d1b18", "dark"], ["#45595b", "dark"], ["#f7d9e1", "light"], ["#ffe14d", "light"]]) {
      on(ground);
      expect(surface(), ground).toBe(expected);
      cleanup();
    }
  });

  it("follows the page's mode where nothing is painted behind it", () => {
    on();
    expect(surface()).toBe("auto");
  });

  it("changes with a footer repainted under it", async () => {
    on("#ffffff");
    expect(surface()).toBe("light");
    await act(async () => {
      document.querySelector("footer")!.style.background = "#111111";
    });
    expect(surface()).toBe("dark");
  });

  it("is only ever one of the two official files", () => {
    on("#1d1b18");
    expect([...document.querySelectorAll(".zimos-logo img")].map((img) => img.getAttribute("src"))).toEqual(["/brand/zimos-logo-light.png", "/brand/zimos-logo-dark.png"]);
  });
});

describe("a ground's luminance", () => {
  it("is read from every way a browser writes a computed colour", () => {
    expect(groundLuminance("rgb(255, 255, 255)")).toBeCloseTo(1);
    expect(groundLuminance("rgb(0 0 0 / 90%)")).toBe(0);
    expect(groundLuminance("color(srgb 1 1 1)")).toBeCloseTo(1);
    expect(groundLuminance("oklch(0.208 0.042 97.4)")).toBeLessThan(0.02);
    expect(groundLuminance("oklab(0.959 0.01 0.01)")).toBeGreaterThan(0.8);
  });

  it("is nobody's for a ground that is seen through", () => {
    expect(groundLuminance("rgba(0, 0, 0, 0)")).toBeNull();
    expect(groundLuminance("oklch(0.2 0.04 97 / 0.1)")).toBeNull();
    expect(groundLuminance("transparent")).toBeNull();
  });
});
