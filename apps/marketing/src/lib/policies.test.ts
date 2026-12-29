import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { POLICY_SLUGS, companyDetails, policyPage } from "./policies";

/** What the site does not show (the owner, 2026-12-29), and that no hole is left where it was filled in. */
describe("the policy pages and the contact page", () => {
  it.each(locales.flatMap((locale) => POLICY_SLUGS.map((slug) => [locale, slug] as const)))("give no phone, address or commercial registration (%s/%s)", (locale, slug) => {
    const page = JSON.stringify(policyPage(slug, locale));
    expect(page).not.toMatch(/010\d{8}|طنطا|Tanta|سجل تجاري|السجل التجاري|commercial registration|واتساب|whatsapp/i);
    expect(page).not.toMatch(/\{\w+\}/);
    expect(Object.keys(companyDetails(locale))).not.toEqual(expect.arrayContaining(["phone"]));
  });
});
