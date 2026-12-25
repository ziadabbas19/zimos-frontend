import { screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { fmt, getIntlLocale, getLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { renderWithProviders } from "@/test/renderWithProviders";
import { dictionaryLoader, LANGUAGES } from "./languages";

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

afterEach(() => localStorage.removeItem("zimos.locale"));

describe("the dashboard's languages", () => {
  it("reads in the language chosen, keeps it, and leaves what is not translated in English", async () => {
    const { user } = renderWithProviders(<Page />);
    await user.click(screen.getByRole("button", { name: "Language: English" }));
    await user.click(await screen.findByRole("button", { name: /^Français/ }));

    expect(await screen.findByRole("heading", { name: "Commandes" })).toBeInTheDocument();
    expect(screen.getByText("Afficher 3 de plus")).toBeInTheDocument();
    expect(screen.getByText("A line no dictionary has")).toBeInTheDocument();
    expect(localStorage.getItem("zimos.locale")).toBe("fr");
    expect(document.documentElement).toHaveAttribute("lang", "fr");
    expect(document.documentElement).toHaveAttribute("dir", "ltr");
    expect([getLocale(), getIntlLocale()]).toEqual(["en", "fr-FR"]);
  });

  it("turns the page round for Hebrew and Urdu as for Arabic", async () => {
    const { user } = renderWithProviders(<Page />);
    for (const [name, code] of [["עברית", "he"], ["اردو", "ur"], ["العربية", "ar"]] as const) {
      await user.click(screen.getByRole("button", { name: /^(Language|שפה|زبان):/ }));
      await user.click(await screen.findByRole("button", { name: new RegExp(`^${name}`) }));
      await waitFor(() => expect(document.documentElement).toHaveAttribute("lang", code));
      expect(document.documentElement).toHaveAttribute("dir", "rtl");
      await screen.findByRole("button", { name: /^(שפה|زبان|اللغة):/ });
    }
  });

  it("has a dictionary for each, with the same texts and the same blanks to fill", async () => {
    const holes = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    const others = LANGUAGES.filter(({ code }) => code !== "en" && code !== "ar");
    const [first, ...rest] = await Promise.all(others.map(({ code }) => dictionaryLoader(code)!()));
    for (const dictionary of rest) expect(Object.keys(dictionary)).toEqual(Object.keys(first!));
    for (const dictionary of [first!, ...rest])
      for (const [english, text] of Object.entries(dictionary)) {
        expect(text.trim()).not.toBe("");
        expect(holes(text)).toEqual(holes(english));
      }
  });
});
