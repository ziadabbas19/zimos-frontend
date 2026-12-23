import { describe, expect, it } from "vitest";
import { storeLogoOf, storeTabIconOf } from "./storeIcon";

const logo = "https://cdn.example.com/logo.png";
const favicon = "https://cdn.example.com/favicon.png";

describe("a store's pictures in the dashboard", () => {
  it("puts the logo beside the name and the tab icon on the tab, each standing in for the other", () => {
    const both = { logoUrl: logo, settings: { general: { favicon_url: favicon } } };
    expect(storeLogoOf(both)).toBe(logo);
    expect(storeTabIconOf(both)).toBe(favicon);
    expect(storeTabIconOf({ logoUrl: logo, settings: {} })).toBe(logo);
    expect(storeLogoOf({ logoUrl: null, settings: { general: { favicon_url: favicon } } })).toBe(favicon);
  });

  it("has no picture for a store without one, or with something that is not a web address", () => {
    expect(storeLogoOf({ logoUrl: null, settings: {} })).toBeNull();
    expect(storeTabIconOf(null)).toBeNull();
    expect(storeLogoOf({ logoUrl: "javascript:alert(1)", settings: { general: { favicon_url: 7 } } } as never)).toBeNull();
  });
});
