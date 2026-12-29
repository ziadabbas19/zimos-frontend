import { describe, expect, it } from "vitest";
import { storeLanguageOf } from "./storeLanguage";

describe("storeLanguageOf", () => {
  it("is what the merchant picked, else what the store is written in, else Arabic", () => {
    expect(storeLanguageOf({ themeSettings: { shopperDisplay: { locale: "en" } }, defaultLocale: "ar-EG" })).toBe("en");
    expect(storeLanguageOf({ themeSettings: { shopperDisplay: { locale: "ar" } }, defaultLocale: "en" })).toBe("ar");
    expect(storeLanguageOf({ themeSettings: {}, defaultLocale: "en-US" })).toBe("en");
    expect(storeLanguageOf({ themeSettings: {}, defaultLocale: "fr" })).toBe("ar");
    expect(storeLanguageOf(null)).toBe("ar");
  });
});
