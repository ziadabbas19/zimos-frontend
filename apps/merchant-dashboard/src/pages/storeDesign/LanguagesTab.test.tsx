import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import type { TranslationsOverview, Workspace } from "@store-builder/api-client";
import { api, fake, workspaceMock, type ListedWorkspace } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { LanguagesTab } from "./LanguagesTab";
import { ShopperLookSection } from "./ShopperLanguageSection";

/**
 * Languages → "Shoppers' language": the language the store opens in and the
 * language button, saved in themeSettings.shopperDisplay (read by the
 * storefront's lib/shopperDisplay and by the API) — and General → "The store on
 * a phone", the look and the bars kept beside it.
 */

const OVERVIEW: TranslationsOverview = {
  defaultLocale: "ar",
  available: ["ar", "en"],
  totalFields: 0,
  languages: [{ locale: "ar", isDefault: true, translatedFields: 0, percent: 100 }],
};

/** The store as this tab loaded it, and as the server holds it when a save reads it again. */
function setup(loaded: Record<string, unknown>, onServer: Record<string, unknown> = loaded, screenUnderTest = <LanguagesTab />) {
  workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", themeSettings: loaded });
  api.request.mockImplementation(async (path: string) => {
    if (path.endsWith("/translations/overview")) return OVERVIEW;
    throw new Error(`Unexpected request ${path}`);
  });
  api.listWorkspaces.mockResolvedValue([fake<ListedWorkspace>({ id: "ws_1", themeSettings: onServer })]);
  api.updateWorkspace.mockImplementation(async (_id, payload) => fake<Workspace>({ id: "ws_1", ...payload }));
  return renderWithProviders(screenUnderTest);
}

const setupLook = (loaded: Record<string, unknown>, onServer?: Record<string, unknown>) => setup(loaded, onServer, <ShopperLookSection />);

const opensIn = () => screen.findByRole("radiogroup", { name: "Store opens in" });
const button = () => screen.getByRole("checkbox", { name: /Show the language button/ });

describe("General: the floating bar", () => {
  it("is offered only with the bar on, and saves its offers button beside its look", async () => {
    const { user } = setupLook({ mobileToolbar: true, toolbar: { style: "floating" } });
    expect(screen.getByRole("checkbox", { name: /Floating bar/ })).toBeChecked();
    await user.type(screen.getByLabelText("Offers button: its name"), "Offers");
    await user.type(screen.getByLabelText("Offers button: its link"), "/products");
    await user.click(screen.getByRole("button", { name: "Save the button" }));
    await waitFor(() =>
      expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", {
        themeSettings: { mobileToolbar: true, toolbar: { style: "floating", offer: { label: "Offers", href: "/products" } } },
      })
    );
  });

  it("is not there while the bar is off", async () => {
    setupLook({});
    expect(screen.queryByRole("checkbox", { name: /Floating bar/ })).toBeNull();
  });
});

describe("General: the product page's choices", () => {
  it("saves the description's place and one badge for the whole store, and clears the badge again", async () => {
    const { user } = setupLook({});
    await user.selectOptions(screen.getByRole("combobox", { name: "Product description" }), "after");
    await waitFor(() => expect(api.updateWorkspace).toHaveBeenLastCalledWith("ws_1", { themeSettings: { productAbout: "after" } }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Discount badge" }), "amount");
    await waitFor(() => expect(api.updateWorkspace).toHaveBeenLastCalledWith("ws_1", { themeSettings: { discountBadge: { style: "amount", min: 0 } } }));
  });

  it("puts the product's video on its first picture in place of after the price", async () => {
    const { user } = setupLook({ videoAfterBuy: true });
    const place = screen.getByRole("combobox", { name: "Product video" });
    expect((place as HTMLSelectElement).value).toBe("after");
    await user.selectOptions(place, "first");
    await waitFor(() => expect(api.updateWorkspace).toHaveBeenLastCalledWith("ws_1", { themeSettings: { videoFirst: true } }));
  });
});

describe("Languages: shoppers' language", () => {
  it("reads a store that never chose as Arabic, with no button", async () => {
    setup({});
    expect(within(await opensIn()).getByRole("radio", { name: "Arabic" })).toHaveAttribute("aria-checked", "true");
    expect(button()).not.toBeChecked();
  });

  it("shows what the store saved", async () => {
    setup({ shopperDisplay: { locale: "en", localeSwitch: true } });
    expect(within(await opensIn()).getByRole("radio", { name: "English" })).toHaveAttribute("aria-checked", "true");
    expect(button()).toBeChecked();
  });

  it("switches the button on, on the server's latest settings", async () => {
    // Saved from another screen after this one loaded: it must survive.
    const { user } = setup({ xsLook: "01" }, { xsLook: "01", productCountdownHours: 6 });
    await opensIn();

    await user.click(button());

    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledTimes(1));
    expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", {
      themeSettings: { xsLook: "01", productCountdownHours: 6, shopperDisplay: { locale: "ar", localeSwitch: true } },
    });
    expect(workspaceMock.applySavedWorkspace).toHaveBeenCalled();
  });

  it("opens the store in English, keeping the rest of the setting", async () => {
    const saved = { shopperDisplay: { localeSwitch: true, colorMode: "dark" } };
    const { user } = setup(saved);

    await user.click(within(await opensIn()).getByRole("radio", { name: "English" }));

    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledTimes(1));
    expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", {
      themeSettings: { shopperDisplay: { localeSwitch: true, colorMode: "dark", locale: "en" } },
    });
  });

  it("says where the switch is for a store on its own header", async () => {
    setup({});
    await opensIn();
    expect(button()).toHaveAccessibleName(/website editor → Header/);
  });
});

describe("General: shoppers' look", () => {
  const looksIn = () => screen.findByRole("radiogroup", { name: "Store looks" });
  const modeButton = () => screen.getByRole("checkbox", { name: /Show the light\/dark button/ });

  it("reads a store that never chose as light, with no button", async () => {
    setupLook({ xsLook: "05" });
    expect(within(await looksIn()).getByRole("radio", { name: "Light" })).toHaveAttribute("aria-checked", "true");
    expect(modeButton()).not.toBeChecked();
  });

  it("opens the store dark, writing the look only once it is chosen", async () => {
    const { user } = setupLook({ xsLook: "05" });

    await user.click(within(await looksIn()).getByRole("radio", { name: "Dark" }));

    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledTimes(1));
    expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", {
      themeSettings: { xsLook: "05", shopperDisplay: { locale: "ar", localeSwitch: false, colorMode: "dark" } },
    });
  });

  it("shows the light/dark button, keeping the language as it was", async () => {
    const { user } = setupLook({ xsLook: "05", shopperDisplay: { locale: "en", localeSwitch: true } });
    await looksIn();

    await user.click(modeButton());

    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledTimes(1));
    expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", {
      themeSettings: { xsLook: "05", shopperDisplay: { locale: "en", localeSwitch: true, colorModeSwitch: true } },
    });
  });

  it("offers nothing to switch on a template that is dark already", async () => {
    setupLook({ xsLook: "22" });
    expect(screen.getByText(/template is dark already/)).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Store looks" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /Show the light\/dark button/ })).toBeNull();
  });
});

describe("Numbers, and the bars of a phone", () => {
  it.each([
    [/1, 2, 3 in Arabic/, { shopperDisplay: { locale: "ar", localeSwitch: false, digits: "latin" } }, <LanguagesTab />],
    [/Hide \.00 on whole prices/, { shopperDisplay: { locale: "ar", localeSwitch: false, wholePrices: true } }, <LanguagesTab />],
    [/Buy bar with the product on it/, { shopperDisplay: { locale: "ar", localeSwitch: false }, buyBar: { style: "card" } }, <ShopperLookSection />],
    [/Bottom bar on phones/, { shopperDisplay: { locale: "ar", localeSwitch: false }, mobileToolbar: true }, <ShopperLookSection />],
  ])("is off until chosen, then saves only itself: %s", async (name, expected, where) => {
    const { user } = setup({}, { shopperDisplay: { locale: "ar", localeSwitch: false }, productCountdownHours: 6 }, where);
    const box = await screen.findByRole("checkbox", { name });
    expect(box).not.toBeChecked();

    await user.click(box);

    await waitFor(() => expect(api.updateWorkspace).toHaveBeenCalledTimes(1));
    expect(api.updateWorkspace).toHaveBeenCalledWith("ws_1", { themeSettings: { productCountdownHours: 6, ...expected } });
  });
});

describe("Languages: translations being typed", () => {
  const TWO: TranslationsOverview = {
    ...OVERVIEW,
    languages: [...OVERVIEW.languages, { locale: "en", isDefault: false, translatedFields: 0, percent: 0 }],
  };

  it("asks before another list takes their place", async () => {
    workspaceMock.currentWorkspace = fake<Workspace>({ id: "ws_1", name: "Nile Store", themeSettings: {} });
    api.request.mockImplementation(async (path: string) => {
      if (path.endsWith("/translations/overview")) return TWO;
      if (path.includes("/translations")) return { items: [{ entityId: "p1", source: { name: "قميص", description: "" }, translation: { name: "", description: "" } }] };
      throw new Error(`Unexpected request ${path}`);
    });
    const { user } = renderWithProviders(<LanguagesTab />);
    const name = await screen.findByRole("textbox", { name: /قميص/ });
    await user.type(name, "Shirt");
    await user.click(screen.getByRole("button", { name: "Collections" }));
    await user.click(await screen.findByRole("button", { name: "Keep editing" }));
    expect(screen.getByRole("textbox", { name: /قميص/ })).toHaveValue("Shirt");
    expect(screen.getByRole("button", { name: "Products" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "Collections" }));
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Collections" })).toHaveAttribute("aria-pressed", "true"));
  });
});
