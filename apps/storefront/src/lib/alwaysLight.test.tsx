// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { pageColorModeScript, pageColorModeSource } from "./pageColorMode";
import { DEFAULT_HEADER, readHeaderShell } from "./storeShell";
import { resolveColorMode, storeColorModeOptions } from "./storeColorMode";

vi.mock("./features", async (importOriginal) => ({ ...(await importOriginal<object>()), ALWAYS_LIGHT_ENABLED: true }));

describe("every store light (ALWAYS_LIGHT_ENABLED)", () => {
  it("draws a template's store light, even when its merchant chose dark and the shopper pressed dark", () => {
    const dark = { xsLook: "05", shopperDisplay: { colorMode: "dark", colorModeSwitch: true } };
    expect(storeColorModeOptions(dark)).toEqual({ capable: false, button: false, fallback: "light" });
    expect(resolveColorMode(dark, "dark")).toBe("light");
  });

  it("shows no light/dark switch in a store's own header, so the shopper's phone does not decide", () => {
    expect(DEFAULT_HEADER.showTheme).toBe(false);
    const shown = { header: { show: { theme: true } } };
    expect(readHeaderShell(shown).showTheme).toBe(false);
    expect(pageColorModeSource(shown)).toBe("store");
    // The script that takes the device's dark off <html> runs on every store.
    expect(pageColorModeScript(shown, "light")).toContain('classList.remove("dark")');
  });
});
