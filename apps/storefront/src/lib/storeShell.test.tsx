// @vitest-environment node
import { describe, expect, it } from "vitest";
import { DEFAULT_HEADER, readHeaderShell, readShellOverride } from "./storeShell";

describe("the header's navigation layout", () => {
  it("is the top bar for a store that saved nothing", () => {
    expect(DEFAULT_HEADER.layout).toBe("top");
    expect(readHeaderShell(undefined)).toBe(DEFAULT_HEADER);
    expect(readHeaderShell({}).layout).toBe("top");
    expect(readHeaderShell({ primaryColor: "#112233", header: { announcement: { enabled: false } } }).layout).toBe("top");
  });

  it("is the side column only for the one saved value", () => {
    expect(readHeaderShell({ header: { layout: "side" } }).layout).toBe("side");
    for (const layout of ["top", "SIDE", "left", "", true, 1, null, { side: true }]) {
      expect(readHeaderShell({ header: { layout } }).layout).toBe("top");
    }
  });

  it("changes nothing else the header reads", () => {
    const saved = { menu: [{ label: "Shop", href: "/products" }], logo: { size: "lg", align: "center" }, show: { cart: false }, sticky: false };
    const { layout: top, ...before } = readHeaderShell({ header: saved });
    const { layout: side, ...after } = readHeaderShell({ header: { ...saved, layout: "side" } });
    expect(top).toBe("top");
    expect(side).toBe("side");
    expect(after).toEqual(before);
  });
});

describe("an editor override's store fonts", () => {
  it("are kept as an object, null for none picked, and absent when the editor sent none", () => {
    const fonts = { primaryAr: "cairo", header: { en: "lora" } };
    expect(readShellOverride({ header: {}, footer: null, fonts })?.fonts).toEqual(fonts);
    expect(readShellOverride({ header: {}, footer: null, fonts: null })?.fonts).toBe(null);
    expect(readShellOverride({ header: {}, footer: null, fonts: "cairo" })?.fonts).toBe(null);
    expect("fonts" in (readShellOverride({ header: {}, footer: null }) ?? {})).toBe(false);
  });
});
