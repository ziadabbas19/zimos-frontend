import { afterEach, describe, expect, it } from "vitest";
import { pageColorModeScript, pageColorModeSource } from "./pageColorMode";

/** Runs the script as the browser does while parsing, on a page the root layout already made dark. */
function open(themeSettings: unknown, mode: "light" | "dark" = "light") {
  const html = document.documentElement;
  html.classList.add("dark");
  html.style.colorScheme = "dark";
  const script = pageColorModeScript(themeSettings, mode);
  if (script) new Function(script)();
  return { dark: html.classList.contains("dark"), scheme: html.style.colorScheme };
}

describe("a store's pages on a phone set to dark", () => {
  afterEach(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.style.colorScheme = "";
  });

  it("stay in the store's own light on an imported template", () => {
    expect(open({ xsLook: "24" })).toEqual({ dark: false, scheme: "light" });
  });

  it("are dark from the store's wrapper alone when the template itself is", () => {
    expect(open({ xsLook: "05", shopperDisplay: { colorMode: "dark" } }, "dark")).toEqual({ dark: false, scheme: "dark" });
  });

  it("stay light on the store's own header once the merchant hides the switch", () => {
    expect(open({ header: { show: { theme: false } } })).toEqual({ dark: false, scheme: "light" });
  });

  it("follow the device, with no script at all, on a store that shows the switch", () => {
    expect(pageColorModeSource({})).toBe("device");
    expect(pageColorModeScript(null, "light")).toBe("");
    expect(open({})).toEqual({ dark: true, scheme: "dark" });
  });
});
