import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StoreShowcase } from "@/components/store-showcase";
import { StoreViewer } from "@/components/store-viewer";
import { getHome } from "@/content/home";
import { getDictionary } from "@/i18n/dictionaries";
import { GALLERY, SHOT_CREDITS } from "@/lib/store-shots";
import CreditsPage from "./page";

/**
 * The store designs' credits live on the credits page, in both languages,
 * with every name and link the gallery used to carry; the gallery itself no
 * longer writes them, and the footer links to the page. Opened, an imported
 * design goes by its number and is never called ZIMOS's own.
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
    const { credits } = getDictionary(locale);
    const { templateLabel } = getHome(locale).templates;

    expect(screen.getByRole("heading", { level: 1, name: credits.title })).toBeTruthy();
    for (const [n, name] of DESIGNS) {
      expect(screen.getByText(new RegExp(`${templateLabel.replace("{n}", n)}:`))).toBeTruthy();
      // A merchant's store wears another design's header, so one design may be credited twice.
      expect(screen.getAllByText(new RegExp(`^${name} by`)).length).toBeGreaterThan(0);
    }
    const authors = screen.getAllByRole("link", { name: "Colorlib" });
    expect(authors.map((a) => a.getAttribute("href"))).toEqual(Array(by("Colorlib")).fill("https://colorlib.com"));
    const licences = screen.getAllByRole("link", { name: "CC BY 3.0" });
    expect(licences.map((a) => a.getAttribute("href"))).toEqual(Array(under("CC BY 3.0")).fill("https://creativecommons.org/licenses/by/3.0/"));
    // ZIMOS's own design is not an imported one: no line for it.
    expect(screen.queryByText(new RegExp(`${templateLabel.replace("{n}", "23")}:`))).toBeNull();
  });

  it.each(["ar", "en"] as const)("is linked from the footer, and the gallery carries no credit, in %s", (locale) => {
    const links = getDictionary(locale).footer.groups.flatMap((group) => group.links);
    expect(links.map((link) => link.href)).toContain("/credits");

    const { templates } = getHome(locale);
    render(<StoreShowcase copy={templates} locale={locale} />);
    expect(screen.queryByRole("link", { name: "Colorlib" })).toBeNull();
    expect(screen.queryByText(/CC BY/)).toBeNull();
    for (const [, name] of DESIGNS) expect(screen.queryByText(new RegExp(`${name} by`))).toBeNull();
    cleanup();
    render(<StoreViewer copy={templates} locale={locale} list={[0]} at={0} onMove={() => {}} onClose={() => {}} />);
    expect(screen.getByText(new RegExp(templates.templateLabel.replace("{n}", GALLERY[0].look)))).toBeTruthy();
    expect(screen.queryByText(new RegExp(templates.ownBadge))).toBeNull();
  });
});
