import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { CUTS, SCREENS, cutFiles, cutThemesOf, shotFiles, themesOf, type Cut, type Screen } from "./product-shots";

/** public/product holds the pictures the site names, all of them and nothing else. */
describe("the product's pictures", () => {
  // jsdom gives the module an http URL, so the folder comes from __dirname.
  const files = readdirSync(resolve(__dirname, "../../public/product")).map((file) => `/product/${file}`);
  const screens = (Object.keys(SCREENS) as Screen[]).flatMap((screen) =>
    SCREENS[screen].devices.flatMap((device) => locales.flatMap((locale) => themesOf(screen).flatMap((theme) => shotFiles(screen, device, locale, theme).map(({ file }) => file))))
  );
  const cuts = (Object.keys(CUTS) as Cut[]).flatMap((cut) => locales.flatMap((locale) => cutThemesOf(cut).flatMap((theme) => cutFiles(cut, locale, theme))));
  const named = [...screens, ...cuts];

  it("exist, in both languages and at every width: whole screens, and the parts cut from them", () => {
    expect(named.filter((file) => !files.includes(file))).toEqual([]);
  });

  it("have no leftovers beside them", () => {
    const others = ["/product/iphone.webp", "/product/case.webp", "/product/charger.webp"];
    expect(files.filter((file) => !named.includes(file) && !others.includes(file))).toEqual([]);
  });
});
