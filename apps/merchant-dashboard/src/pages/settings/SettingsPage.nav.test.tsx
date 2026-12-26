import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { Workspace } from "@store-builder/api-client";
import { fake, workspaceMock } from "@/test/mocks";
import { currentPath, renderWithProviders } from "@/test/renderWithProviders";
import { SettingsPage } from "./SettingsPage";

/** A wide screen: the list and the section stand side by side. */
function desktop() {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: query.includes("min-width"),
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    dispatchEvent: () => false,
  }));
}

function store(role: string) {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", slug: "nile", role, themeSettings: {} });
}

function list() {
  return screen.getByRole("navigation", { name: "Settings: sections" });
}

function rowNames(): string[] {
  return within(list())
    .getAllByRole("button")
    .map((row) => row.querySelector("span.truncate")?.textContent ?? "");
}

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute("data-glass");
});

describe("the settings menu", () => {
  it("lists our sections under their headings, each with its coloured tile", () => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: "/settings" });

    expect(within(list()).getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "The store",
      "Messages",
      "Team",
      "My account",
      "For developers",
    ]);
    expect(rowNames()).toEqual([
      "Store identity",
      "Time zone and invoices",
      "WhatsApp",
      "Order emails",
      "Members and invites",
      // Its password and signing out of every device are always there (two-step sign-in is its part behind a switch).
      "Profile and security",
      "Language and look",
      "Notifications",
      "API keys and webhooks",
    ]);
    const tones = Object.fromEntries(
      within(list())
        .getAllByRole("button")
        .map((row) => [row.dataset.sectionId, row.querySelector('[data-slot="settings-tile"]')?.getAttribute("data-tone")])
    );
    expect(tones).toMatchObject({ members: "blue", profile: "blue", appearance: "purple", notifications: "red", developers: "gray" });
  });

  it("has no screens of his that this API has no route for", () => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: "/settings" });
    for (const name of ["Groups", "Transfer ownership", "Devices", "My apps", "AI assistants"]) {
      expect(within(list()).queryByRole("button", { name: new RegExp(name) })).not.toBeInTheDocument();
    }
  });

  it.each([
    ["fonts", "/settings?tab=identity", "Store identity"],
    ["whatsapp-message", "/settings?tab=whatsapp", "WhatsApp"],
    ["security", "/settings?tab=profile", "Profile and security"],
  ])("opens the section that holds it now from an old link: %s", async (old, to, name) => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: `/settings?tab=${old}` });
    await waitFor(() => expect(currentPath()).toBe(to));
    expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
  });

  it.each([
    ["catalog", "/store-settings/product-listing"],
    ["order-bump", "/store-settings/checkout-form"],
    ["billing", "/subscription"],
  ])("goes to the page that holds it now from an old link: %s", async (old, to) => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: `/settings?tab=${old}` });
    await waitFor(() => expect(currentPath()).toBe(to));
  });

  it("opens Language and look from the list on a phone, with the glass switch in it", async () => {
    store("owner");
    const { user } = renderWithProviders(<SettingsPage />, { route: "/settings" });
    // A phone with nothing chosen: the list is the page.
    expect(screen.queryByRole("heading", { level: 2, name: "Language and look" })).not.toBeInTheDocument();

    await user.click(within(list()).getByRole("button", { name: /Language and look/ }));

    expect(currentPath()).toBe("/settings?tab=appearance");
    expect(screen.getByRole("heading", { level: 2, name: "Language and look" })).toBeInTheDocument();
    // The section is a file of its own (lazyWindow): a busy machine takes over a second to bring it.
    const glass = await screen.findByRole("switch", { name: "Glass surfaces" }, { timeout: 20_000 });
    expect(glass).toHaveAttribute("aria-checked", "true");
    await user.click(glass);
    expect(document.documentElement).toHaveAttribute("data-glass", "off");
  });

  it("shows the first section on a wide screen, marks it in the list and says so in the address", async () => {
    store("owner");
    desktop();
    renderWithProviders(<SettingsPage />, { route: "/settings" });
    expect(await screen.findByRole("heading", { name: "Store profile" })).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe("/settings?tab=identity"));
    expect(within(list()).getByRole("button", { name: /Store identity/ })).toHaveAttribute("aria-current", "page");
  });

  it("still lands on the right section from a link written before the list (#whatsapp)", async () => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: "/settings#whatsapp" });
    await waitFor(() => expect(currentPath()).toBe("/settings?tab=whatsapp"));
    expect(screen.getByRole("heading", { level: 2, name: "WhatsApp" })).toBeInTheDocument();
  });

  it("finds a section by a word in either language", async () => {
    store("owner");
    const { user } = renderWithProviders(<SettingsPage />, { route: "/settings" });
    await user.type(screen.getByRole("searchbox", { name: "Search the sections" }), "زجاج");
    expect(rowNames()).toEqual(["Language and look"]);
  });

  it("names the sections in formal Arabic", () => {
    store("owner");
    renderWithProviders(<SettingsPage />, { route: "/settings", locale: "ar" });
    const menu = screen.getByRole("navigation", { name: "أقسام الإعدادات" });
    expect(within(menu).getAllByRole("heading").map((heading) => heading.textContent)).toEqual(["المتجر", "الرسائل", "الفريق", "حسابي", "للمطوّرين"]);
    expect(within(menu).getByRole("button", { name: /اللغة والشكل/ })).toBeInTheDocument();
    expect(within(menu).getByRole("button", { name: /الأعضاء والدعوات/ })).toBeInTheDocument();
  });
});
