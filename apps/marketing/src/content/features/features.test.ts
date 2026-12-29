import { describe, expect, it } from "vitest";
import { matchesQuery, searchable } from "@/lib/searchable";
import { ar } from "./ar";
import { en } from "./en";
import { FEATURE_SECTION_IDS } from "./types";

/**
 * The features page's words (content/features): both languages say the same
 * things, and none of what the owner keeps off the page appears — brand names
 * of shipping companies and payment gateways, "COD platform", prices or
 * "cheapest", AI or "smart", Shopify, device notifications, total counts or
 * any number that reads as a plan's limit, what the list marks as not built,
 * and the promises the code does not keep.
 */

/** Every string in the copy, wherever it sits. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

const KEPT_OFF: RegExp[] = [
  /\bCOD\b/,
  /cash on delivery platform/i,
  /بوسطة|Bosta/i,
  /مايلرز|Mylerz/i,
  /J&T|جي آند تي/i,
  /باي ?موب|Paymob/i,
  /كاشير|Kashier/i,
  /فواتيرك|Fawaterak/i,
  /أرامكس|Aramex/i,
  /تربو|Turbo/i,
  /\bAI\b|ذكاء اصطناعي|الذكاء الاصطناعي|artificial intelligence/i,
  // On its own, so that a reminder (تذكير) passes.
  /(?<![ء-ي])(ال)?ذكي(ة|ا|ات)?(?![ء-ي])|\bsmart\b/i,
  /Shopify|شوبيفاي/i,
  /107/,
  /push/i,
  /أرخص|cheapest|cheaper/i,
  /\d[\d,.]*\s*(جنيه|ج\.م|EGP|LE\b)/i,
  /\d+\s*(ميزة|features?\b)/i,
  /مستودعات|warehouses?/i,
  /3D/,
  /عمل(ة|ات)|currenc/i,
  /حذف الحساب|delete (your|the) account/i,
  /كلمة السر|change (your )?password/i,
  /أدوار مخصصة|custom roles/i,
  /نقل (ال)?ملكية|ownership/i,
  /حملات واتساب|broadcast/i,
  /عروض أسعار|quotes?\b/i,
  /حجز مواعيد|appointment/i,
];

/** What the list used to promise and the code does not do (checked 2026-12-27). */
const NOT_SO: RegExp[] = [
  /every (shipping|courier) company|كل شركات الشحن/i,
  /every payment method|كل طرق الدفع/i,
  /every cost|كل التكاليف/i,
  /in one PDF|PDF واحد/i,
  /no refresh|دون إعادة تحميل/i,
];

describe("the features copy", () => {
  it("has every subject, with the same number of features in both languages", () => {
    for (const id of FEATURE_SECTION_IDS) {
      expect(ar.sections[id].items.length, id).toBeGreaterThan(0);
      expect(en.sections[id].items.length, id).toBe(ar.sections[id].items.length);
      expect(Boolean(en.sections[id].shot), id).toBe(Boolean(ar.sections[id].shot));
    }
    expect(Object.keys(ar.sections)).toEqual([...FEATURE_SECTION_IDS]);
    expect(Object.keys(en.sections)).toEqual([...FEATURE_SECTION_IDS]);
  });

  it("names no feature twice in a language", () => {
    for (const copy of [ar, en]) {
      const titles = FEATURE_SECTION_IDS.flatMap((id) => copy.sections[id].items.map((item) => item.title));
      expect(new Set(titles).size).toBe(titles.length);
    }
  });

  it.each([
    ["ar", ar],
    ["en", en],
  ])("keeps off the page what the owner keeps off it, and what isn't so (%s)", (_, copy) => {
    const found = strings(copy).flatMap((text) =>
      [...KEPT_OFF, ...NOT_SO].filter((rule) => rule.test(text)).map((rule) => `${rule} in “${text}”`),
    );
    expect(found).toEqual([]);
  });

  // No number that reads as a plan's limit (products, roles, sections…): the
  // page does not tell plans apart. Only the redirect codes and GA4's name
  // carry digits.
  it.each([
    ["ar", ar],
    ["en", en],
  ])("shows no number but the allowed ones (%s)", (_, copy) => {
    const allowed = /301\/302|GA4/g;
    const found = strings(copy).filter((text) => /[0-9٠-٩]/.test(text.replace(allowed, "")));
    expect(found).toEqual([]);
  });

  // The 7-day free trial is gone (the owner, 2026-11-14): a merchant builds
  // the store first and subscribes when it is ready to publish.
  it.each([
    ["ar", ar],
    ["en", en],
  ])("promises no free trial (%s)", (_, copy) => {
    const trial = /تجرب\S* مجاني|مجان\S* 7|free trial|free for \d+ days|\d+-day/i;
    expect(strings(copy).filter((text) => trial.test(text))).toEqual([]);
  });

  // The owner, 2026-10-22: the site's Arabic is read without them.
  it("is written without diacritics in Arabic", () => {
    expect(strings(ar).filter((text) => /[ً-ْ]/.test(text))).toEqual([]);
  });
});

describe("the features search", () => {
  it("ignores hamza forms, taa marbuta, alef maqsura, diacritics and case", () => {
    expect(searchable("أسعار إضافية آخر")).toBe(searchable("اسعار اضافيه اخر"));
    expect(searchable("مُسلَّم")).toBe("مسلم");
    expect(searchable("على")).toBe(searchable("علي"));
    expect(searchable("WhatsApp")).toBe("whatsapp");
  });

  // What merchants type, which the page's own words say another way.
  it.each([
    ["ar", ar, ["ربح", "كوبون", "دومين", "فيسبوك", "تيك توك", "اكسل", "فاتورة", "كول سنتر", "مندوب", "فيزا", "لوجو", "سلة متروكة"]],
    ["en", en, ["coupon", "facebook", "staff", "bulk", "abandoned cart", "variants", "cod", "loyalty", "affiliate", "visitors", "vat", "zapier"]],
  ] as const)("finds a feature by the words merchants use for it (%s)", (_, copy, words) => {
    const cards = FEATURE_SECTION_IDS.flatMap((id) => {
      const { title, intro, items } = copy.sections[id];
      return items.map((item) => `${title} ${intro} ${item.title} ${item.body} ${item.also ?? ""}`);
    });
    expect(words.filter((word) => !cards.some((card) => matchesQuery(card, word)))).toEqual([]);
  });

  it("needs every word, in any order", () => {
    expect(matchesQuery("شحن مجاني بعد مبلغ", "مبلغ شحن")).toBe(true);
    expect(matchesQuery("شحن مجاني بعد مبلغ", "شحن سريع")).toBe(false);
    expect(matchesQuery("Ad pixels for Meta", "  meta   PIXELS ")).toBe(true);
  });
});
