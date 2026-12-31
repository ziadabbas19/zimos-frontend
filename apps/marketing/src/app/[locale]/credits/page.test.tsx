import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreShowcase } from "@/components/store-showcase";
import { getDictionary } from "@/i18n/dictionaries";
import { SHOT_CREDITS } from "@/lib/store-shots";
import CreditsPage from "./page";

/**
 * The store designs' credits live on the credits page, in both languages,
 * with every name and link the gallery used to carry; the gallery itself no
 * longer writes them, and the footer links to the page. A merchant's own
 * store (look 25) is in the gallery and has no line of its own.
 */

// The header and footer read the router and the console's settings; neither plays a part here.
vi.mock("@/components/site-header", () => ({ SiteHeader: () => null }));
vi.mock("@/components/site-footer", () => ({ SiteFooter: () => null }));

/** Every imported design the gallery shows, with the name its credit carries. */
const DESIGNS = Object.entries(SHOT_CREDITS).map(([look, credit]) => [look, credit.name] as const);
const by = (author: string) => Object.values(SHOT_CREDITS).filter((credit) => credit.author === author).length;
const under = (licence: string) => Object.values(SHOT_CREDITS).filter((credit) => credit.licence === licence).length;

afterEach(cleanup);

describe("the credits page", () => {
  it.each(["ar", "en"] as const)("credits every store design in %s", async (locale) => {
    render(await CreditsPage({ params: Promise.resolve({ locale }) }));
    const dict = getDictionary(locale);

    expect(screen.getByRole("heading", { level: 1, name: dict.credits.title })).toBeTruthy();
    for (const [n, name] of DESIGNS) {
      expect(screen.getByText(new RegExp(`${dict.templates.templateLabel.replace("{n}", n)}:`))).toBeTruthy();
      expect(screen.getByText(new RegExp(`^${name} by`))).toBeTruthy();
    }
    const authors = screen.getAllByRole("link", { name: "Colorlib" });
    expect(authors.map((a) => a.getAttribute("href"))).toEqual(Array(by("Colorlib")).fill("https://colorlib.com"));
    const licences = screen.getAllByRole("link", { name: "CC BY 3.0" });
    expect(licences.map((a) => a.getAttribute("href"))).toEqual(Array(under("CC BY 3.0")).fill("https://creativecommons.org/licenses/by/3.0/"));
    // A merchant's own store is not a template: no line for it.
    expect(screen.queryByText(new RegExp(`${dict.templates.templateLabel.replace("{n}", "25")}:`))).toBeNull();
  });

  it.each(["ar", "en"] as const)("is linked from the footer, and the gallery carries no credit, in %s", (locale) => {
    const dict = getDictionary(locale);
    expect(dict.footer.links.map((l) => l.href)).toContain("/credits");

    render(<StoreShowcase copy={dict.templates} locale={locale} />);
    expect(screen.queryByRole("link", { name: "Colorlib" })).toBeNull();
    expect(screen.queryByText(/CC BY/)).toBeNull();
    for (const [, name] of DESIGNS) expect(screen.queryByText(new RegExp(`${name} by`))).toBeNull();
    expect(screen.getByText(dict.templates.caption)).toBeTruthy();
    expect(screen.getAllByText(new RegExp(dict.templates.liveBadge)).length).toBeGreaterThan(0);
  });
});
