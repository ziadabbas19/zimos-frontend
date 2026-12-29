import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { StorefrontMeta } from "@store-builder/api-client";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";
import { StoreShellProvider } from "@/lib/StoreShellContext";
import { XS_LOGOS } from "@/lib/xsShell";

/*
 * The footer of an imported template: which logo its brand column shows (and
 * says it shows, for the editor's preview), the tile that keeps the store's
 * logo seen on a footer of the other ground than the look's bar
 * (app/xs-shell.css), and ZIMOS's line in its bottom row, which only the plan
 * hides (`removeBranding`).
 */

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/",
  useParams: () => ({ workspaceId: "shop" }),
  useSearchParams: () => new URLSearchParams(),
}));

import { XsFooter } from "./XsFooter";

const INFO = { workspaceId: "shop", id: "shop", slug: "shop", name: "Shop", currency: "EGP", logoUrl: null, phone: null, checkout: {}, orderBump: null } as unknown as StoreInfo;
const STORE_LOGO = "https://media.example.com/shop/logo.png";
const SHELL_CSS = readFileSync(resolve(__dirname, "../../app/xs-shell.css"), "utf8");

function show(
  look: string,
  { logoUrl = STORE_LOGO, footer = {}, removeBranding = false, dark = false, navPages = [] }: { logoUrl?: string | null; footer?: Record<string, unknown>; removeBranding?: boolean; dark?: boolean; navPages?: Record<string, unknown>[] } = {}
) {
  const store = {
    id: "shop",
    name: "Shop",
    slug: "shop",
    logoUrl,
    tagline: null,
    currency: "EGP",
    removeBranding,
    themeSettings: { xsLook: look, footer },
    navPages,
    headerCollections: [],
  } as unknown as StorefrontMeta;
  render(
    <StoreContextProvider locale="en" store={INFO}>
      <StoreShellProvider>
        <style>{SHELL_CSS}</style>
        <div className="brand-theme" data-xs-shell={look} data-color-mode={dark ? "dark" : undefined}>
          <XsFooter store={store} locale="en" year={2026} look={look} />
        </div>
      </StoreShellProvider>
    </StoreContextProvider>
  );
  const title = document.querySelector<HTMLElement>('[data-xs-col="brand"] .xs-footer__title')!;
  return { title, img: title?.querySelector<HTMLImageElement>("img") ?? null, powered: document.querySelector('a[href="https://zimos.co"]') };
}

/** Whether the logo sits on the tile (xs-shell.css): its padding is the tile's. */
const onTile = (img: HTMLImageElement | null) => img !== null && getComputedStyle(img).paddingTop === "8px";

afterEach(cleanup);

describe("an imported template footer's logo", () => {
  it("is never the look's own where the template asks for that: the store's logo, else its name", () => {
    const { title, img } = show("15", { logoUrl: null, footer: { logo: { template: false } } });
    expect(img).toBeNull();
    expect(title.textContent).toContain("Shop");
    cleanup();
    expect(show("15", { footer: { logo: { template: false } } }).img?.getAttribute("src")).toBe(STORE_LOGO);
  });

  it("is the store's logo once the store has one, on every look", () => {
    for (const look of ["05", "15", "01", "04"]) {
      const { title, img } = show(look);
      expect(img?.getAttribute("src")).toBe(STORE_LOGO);
      expect(img?.hasAttribute("data-xs-logo")).toBe(false);
      expect(title.getAttribute("data-logo-source")).toBe("store");
      cleanup();
    }
  });

  it("is fetched lazily, below the fold, so the page neither preloads nor downloads it up front", () => {
    const { img } = show("06");
    expect(img?.getAttribute("loading")).toBe("lazy");
    expect(img?.getAttribute("src")).toBe(STORE_LOGO);
  });

  it("is the template's own with no store logo, and the footer's own picture before both", () => {
    const template = show("05", { logoUrl: null });
    expect(template.img?.getAttribute("src")).toBe(XS_LOGOS["05"].footer);
    expect(template.img?.getAttribute("data-xs-logo")).toBe("template");
    expect(template.title.getAttribute("data-logo-source")).toBe("template");
    cleanup();
    const own = show("05", { footer: { logo: { image: "/media/footer-logo.png" } } });
    expect(own.img?.getAttribute("src")).toBe("/media/footer-logo.png");
    expect(own.title.getAttribute("data-logo-source")).toBe("own");
  });

  it("sits on a tile of the bar's colour where the footer is on the other ground than the bar", () => {
    // Measured on the templates' colours: dark under a white bar, or white under a green or navy one.
    for (const look of ["01", "02", "05", "07", "08", "16"]) {
      expect(onTile(show(look).img), `look ${look}`).toBe(true);
      cleanup();
    }
  });

  it("sits bare where footer and bar share a ground, and on the template's or the footer's own logo", () => {
    for (const look of ["03", "04", "10", "11", "15", "18", "19", "20", "21", "22"]) {
      expect(onTile(show(look).img), `look ${look}`).toBe(false);
      cleanup();
    }
    expect(onTile(show("05", { logoUrl: null }).img)).toBe(false);
    cleanup();
    expect(onTile(show("05", { footer: { logo: { image: "/media/footer-logo.png" } } }).img)).toBe(false);
  });

  it("sits bare in dark mode, and on a footer the merchant gave its own colour", () => {
    expect(onTile(show("05", { dark: true }).img)).toBe(false);
    cleanup();
    expect(onTile(show("05", { footer: { colors: { background: "#ffffff" } } }).img)).toBe(false);
  });
});

describe("ZIMOS's line at the foot of an imported template's footer", () => {
  it("shows on a store whose plan does not hide it", () => {
    expect(show("05").powered).not.toBeNull();
  });

  it("is gone on a store that hides ZIMOS's branding with a plan that allows it", () => {
    expect(show("05", { removeBranding: true }).powered).toBeNull();
  });

  it("comes back on a bottom line saved without it, unless the plan hides it", () => {
    const bottom = [{ id: "rights", type: "rights" }];
    expect(show("05", { footer: { bottom } }).powered).not.toBeNull();
    cleanup();
    expect(show("05", { footer: { bottom }, removeBranding: true }).powered).toBeNull();
  });
});

describe("what a merchant may add to an imported template's footer", () => {
  it("draws none of it until it is chosen", () => {
    show("24");
    const footer = document.querySelector(".xs-footer")!;
    expect(footer.hasAttribute("data-raised")).toBe(false);
    expect(footer.querySelector(".xs-footer__strip, .xs-footer__stack, .xs-footer__title--fold, .xs-footer__policies, [data-across]")).toBeNull();
  });

  it("shows the strip, the panel and the payment picture under the sign-up, with the methods' names for whoever cannot see it", () => {
    show("24", {
      footer: {
        raised: true,
        features: [{ icon: "eye", label: "Look first" }, { icon: "chat", label: "Chat", href: "https://wa.me/20100" }, { label: "Unsafe", href: "javascript:alert(1)" }, { icon: "gift" }],
        columns: [
          { id: "news", type: "newsletter", title: "Join us", placeholder: "Your mail", button: "Join" },
          { id: "pay", type: "payments", text: "Visa\nCash", image: "https://media.example.com/pay.png", under: true },
        ],
      },
    });
    const footer = document.querySelector(".xs-footer")!;
    expect(footer?.hasAttribute("data-raised")).toBe(true);
    expect([...footer.querySelectorAll(".xs-footer__strip li")].map((li) => li.textContent)).toEqual(["Look first", "Chat", "Unsafe"]);
    expect([...footer.querySelectorAll(".xs-footer__strip a")].map((a) => a.getAttribute("href"))).toEqual(["https://wa.me/20100"]);
    const stack = footer.querySelector(".xs-footer__stack")!;
    expect([...stack.children].map((el) => el.getAttribute("data-xs-col"))).toEqual(["news", "pay"]);
    expect(stack.querySelector("img")?.getAttribute("alt")).toBe("Visa, Cash");
    expect(stack.querySelector('input[type="email"]')?.getAttribute("placeholder")).toBe("Your mail");
    expect(stack.querySelector('button[type="submit"]')?.textContent).toBe("Join");
  });

  it("folds the store's own pages and policies with the rest, and only where it folds", () => {
    const navPages = [{ path: "/returns", title: "Returns", showInFooter: true }];
    const columns = [{ id: "own", type: "pages" }];
    show("24", { navPages, footer: { fold: true, columns } });
    const nav = document.querySelector('[data-xs-col="own"]')!;
    expect(nav.querySelector(".xs-footer__title--fold button")).not.toBeNull();
    expect(nav.querySelector("a")?.textContent).toBe("Returns");
    cleanup();
    show("24", { navPages, footer: { columns } });
    expect(document.querySelector('[data-xs-col="own"] .xs-footer__title')).not.toBeNull();
    expect(document.querySelector(".xs-footer__title--fold")).toBeNull();
  });

  it("folds a link group under its title, and opens it on a tap", () => {
    show("24", { footer: { fold: true, groups: [{ title: "Help", links: [{ label: "FAQ", href: "/faq" }] }] } });
    const button = document.querySelector<HTMLButtonElement>(".xs-footer__title--fold button")!;
    expect(button?.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button?.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(button.getAttribute("aria-controls")!)?.hasAttribute("data-open")).toBe(true);
  });

  it("runs the bottom line across with the store's name after the year, and ZIMOS's line still there", () => {
    const { powered } = show("24", { footer: { bottom: [{ id: "rights", type: "rights", label: "Nile" }, { id: "social", type: "social" }] } });
    expect(document.querySelector('[data-xs-part="rights"]')?.textContent).toBe("© 2026 Nile");
    expect(document.querySelector(".xs-footer__bottom")?.hasAttribute("data-across")).toBe(true);
    expect(powered).not.toBeNull();
  });
});
