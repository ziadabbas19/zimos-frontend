import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Integrations } from "@/components/integrations";
import { HELPER_TOPICS, HELPER_WORDS } from "@/content/helper";
import { getHome } from "@/content/home";
import { getDictionary } from "@/i18n/dictionaries";

/**
 * The home page's words (content/home) and the ones every page shares
 * (i18n/dictionaries) under the owner's marketing rules (2026-10-29): no
 * shipping company or payment gateway by name (InstaPay and wallets may be
 * named), and nothing that is not built (AI, a WhatsApp bot). The home page's
 * title and description name the platform and say what it is — an online
 * store builder — so Google tells "Zimos" apart from other things of that
 * name (2026-11-14); since 2026-11-16 neither they nor the hero call it a
 * cash-on-delivery platform: cash on delivery is one of the ways to pay,
 * named where the payments are. The features page's own words have
 * content/features/features.test.ts.
 */

/** Every string in the copy, wherever it sits. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}

const NAMES: RegExp[] = [
  /بوسطة|Bosta/i,
  /مايلرز|Mylerz/i,
  /J&T|جي آند تي|jt-express/i,
  /أرامكس|Aramex/i,
  /تربو|Turbo/i,
  /باي ?موب|Paymob/i,
  /كاشير|Kashier/i,
  /فواتيرك|Fawaterak/i,
];

const KEPT_OFF: RegExp[] = [
  ...NAMES,
  /\bCOD\b/,
  /\bAI\b|ذكاء اصطناعي|الذكاء الاصطناعي|artificial intelligence/i,
  /بوت|\bbots?\b|chatbot/i,
];

/** What the platform does not do, or cannot show (checked in the code, 2026-12-27). */
const NOT_SO: RegExp[] = [
  // The API can hold a percentage of sales on a plan.
  /0% commission|no commission|دون عمولة|بدون عمولة/i,
  /\buptime\b|\bbackups?\b|نسخ احتياطي/i,
  /every (shipping|courier) company|كل شركات الشحن|every payment method|كل طرق الدفع/i,
  /customers? trust|merchants? trust|يثق بنا|آلاف التجار|thousands of (stores|merchants)/i,
];

const hits = (texts: string[], rules: RegExp[]) =>
  texts.flatMap((text) => rules.filter((rule) => rule.test(text)).map((rule) => `${rule} in “${text}”`));

const LANGUAGES = [["ar"], ["en"]] as const;

afterEach(cleanup);

describe("the home page's words", () => {
  it.each(LANGUAGES)("name no shipping company or gateway, and nothing not built or not so (%s)", (locale) => {
    const all = [...strings(getHome(locale)), ...strings(getDictionary(locale)), ...strings(HELPER_WORDS[locale]), ...strings(HELPER_TOPICS[locale])];
    expect(hits(all, [...KEPT_OFF, ...NOT_SO])).toEqual([]);
  });

  it.each(LANGUAGES)("name WhatsApp nowhere: the features page says what it does there (the owner, 2026-12-29) (%s)", (locale) => {
    expect(hits(strings(getHome(locale)), [/whatsapp|واتس/i])).toEqual([]);
  });

  it.each(LANGUAGES)("name Zimos in the title and description, and call it no cash-on-delivery platform there or in the hero (%s)", (locale) => {
    const { meta, hero } = getHome(locale);
    for (const text of [meta.title, meta.description]) expect(text).toMatch(/^Zimos /);
    expect(strings([meta, hero]).filter((text) => /عند الاستلام|cash.on.delivery/i.test(text))).toEqual([]);
  });

  // The 7-day free trial is gone (the owner, 2026-11-14): the home page says
  // what the dashboard does — build the store, pay when it is published. What
  // a plan itself offers is written from the API. Since 2026-12-28 the hero's
  // first button says what is free, the building of the store ("أنشئ متجرك
  // مجانا"), and the line under it when it is paid for.
  it.each([
    ["ar", "أنشئ متجرك مجانا"],
    ["en", "Create your store"],
  ] as const)("promise no free trial (%s)", (locale, button) => {
    const { hero, ...rest } = getHome(locale);
    expect(hero.primaryCta).toBe(button);
    const others = strings([getDictionary(locale).nav, { ...hero, primaryCta: "" }, rest]);
    const trial = /تجرب\S* مجاني|free trial|\b7 أيام|7[- ]days?\b|start (for )?free|try (it )?free|ابدأ مجان|جرب\S* مجان/i;
    expect(others.filter((text) => trial.test(text))).toEqual([]);
  });

  it("describe the platform as a complete store in 5 minutes", () => {
    expect(getHome("ar").meta.description).toContain("منصة لإنشاء متجر إلكتروني كامل في 5 دقائق");
    expect(getHome("en").meta.description).toContain("build a complete online store in 5 minutes");
  });

  // The owner, 2026-10-22: the site's Arabic is read without them. The sample
  // store's own pictures and the quotes keep theirs.
  it("are written without diacritics in Arabic, with 0-9 figures", () => {
    const all = [...strings(getHome("ar")), ...strings(getDictionary("ar"))];
    expect(all.filter((text) => /[\u064b-\u0652]/.test(text))).toEqual([]);
    expect(all.filter((text) => /[\u0660-\u0669]/.test(text))).toEqual([]);
  });

  it("say the same things in both languages, piece for piece", () => {
    const shape = (value: unknown): unknown => {
      if (Array.isArray(value)) return value.map(shape);
      if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)]));
      // The braces a line is filled from, and nothing of its words.
      return typeof value === "string" ? [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort() : typeof value;
    };
    expect(shape(getHome("ar"))).toEqual(shape(getHome("en")));
  });
});

describe("what the platform works with", () => {
  const files = () => readdirSync(resolve(__dirname, "../../public/integrations"));

  it.each(LANGUAGES)("says shipping companies and payment gateways in words, with no brand's mark (%s)", (locale) => {
    const { container } = render(createElement(Integrations, { copy: getHome(locale).integrations, notes: { offer: null, label: "", locale } }));
    expect(hits([container.innerHTML], NAMES)).toEqual([]);
    expect(container.textContent).toMatch(locale === "ar" ? /شركة شحن/ : /shipping company/i);
    expect(container.textContent).toMatch(locale === "ar" ? /بوابة دفع/ : /payment gateway/i);
    expect(container.querySelector('img[src="/integrations/instapay.png"]')).not.toBeNull();
  });

  it("has a file for every mark it shows", () => {
    // jsdom gives the module an http URL, so the folder comes from __dirname.
    const there = files();
    for (const [locale] of LANGUAGES) {
      const marks = getHome(locale).integrations.groups.flatMap((group) => group.rows.flatMap((row) => row.items)).concat(getHome(locale).integrations.tools).flatMap((item) => (item.mark ? [item.mark] : []));
      expect(marks.length).toBeGreaterThan(8);
      for (const mark of marks) expect(there, mark).toContain(mark);
    }
  });

  it("has no shipping company's or gateway's logo file left to serve", () => {
    expect(hits(files(), NAMES)).toEqual([]);
  });
});
