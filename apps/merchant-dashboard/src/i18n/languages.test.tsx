import fs from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LocaleProvider, fmt, getIntlLocale, getLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LANGUAGES } from "./languages";

const STRINGS = {
  en: { orders: "Orders", more: "Show {n} more", own: "A line no dictionary has" },
  ar: { orders: "الطلبات", more: "عرض {n} أخرى", own: "سطر" },
} satisfies Messages;

function Page() {
  const t = useT(STRINGS);
  return (
    <>
      <LanguageSwitch />
      <h1>{t.orders}</h1>
      <p>{fmt(t.more, { n: 3 })}</p>
      <p>{t.own}</p>
    </>
  );
}

/** A dictionary is a large file: the first time it is opened takes the test runner a few seconds. */
const OPENED = { timeout: 20_000 };

const dictionaryOf = (code: string): Record<string, string> => JSON.parse(fs.readFileSync(path.resolve(__dirname, `dictionaries/${code}.json`), "utf8"));

afterEach(() => localStorage.removeItem("zimos.locale"));

describe("before a language is chosen", () => {
  afterEach(() => vi.restoreAllMocks());
  const open = () => render(<LocaleProvider><Page /></LocaleProvider>);

  it("opens in Arabic on an Arabic browser, and in English on any other", async () => {
    vi.spyOn(navigator, "language", "get").mockReturnValue("ar-EG");
    const { unmount } = open();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("dir", "rtl"));
    unmount();
    vi.spyOn(navigator, "language", "get").mockReturnValue("de-DE");
    open();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "en"));
  });

  it("leaves a language already chosen as it is", async () => {
    localStorage.setItem("zimos.locale", "en");
    vi.spyOn(navigator, "language", "get").mockReturnValue("ar-EG");
    open();
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "en"));
  });
});

describe("the dashboard's languages", () => {
  it("reads in the language chosen, keeps it, and leaves what is not translated in English", async () => {
    const { user } = renderWithProviders(<Page />);
    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(await screen.findByRole("button", { name: /^Français/ }));

    expect(await screen.findByRole("heading", { name: "Commandes" }, OPENED)).toBeInTheDocument();
    expect(screen.getByText("Afficher 3 de plus")).toBeInTheDocument();
    expect(screen.getByText("A line no dictionary has")).toBeInTheDocument();
    expect(localStorage.getItem("zimos.locale")).toBe("fr");
    await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", "fr"));
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
    expect([getLocale(), getIntlLocale()]).toEqual(["en", "fr-FR"]);
  }, OPENED.timeout);

  it("turns the page round for Hebrew and Urdu as for Arabic", async () => {
    const { user } = renderWithProviders(<Page />);
    for (const [name, code] of [["עברית", "he"], ["اردو", "ur"], ["العربية", "ar"]] as const) {
      await user.click(screen.getByRole("button", { name: /^(Language|שפה|زبان):/ }));
      await user.click(await screen.findByRole("button", { name: new RegExp(`^${name}`) }));
      await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", code), OPENED);
      expect(document.documentElement).toHaveAttribute("dir", "rtl");
      await screen.findByRole("button", { name: /^(שפה|زبان|اللغة):/ });
    }
  }, 2 * OPENED.timeout);

  it("has a dictionary for each, with the same texts and the same blanks to fill", () => {
    const blanks = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    // Russian and Polish have a second plural besides, under its general form (lib/plural.ts).
    const texts = (dictionary: Record<string, string>) => Object.keys(dictionary).filter((key) => !key.startsWith("few¦"));
    const others = LANGUAGES.filter(({ code }) => code !== "en" && code !== "ar");
    const french = texts(dictionaryOf("fr"));
    for (const { code } of others) {
      const dictionary = dictionaryOf(code);
      expect(texts(dictionary)).toEqual(french);
      expect(Object.entries(dictionary).filter(([key, text]) => !text.trim() || blanks(text) !== blanks(key))).toEqual([]);
    }
  });
});
