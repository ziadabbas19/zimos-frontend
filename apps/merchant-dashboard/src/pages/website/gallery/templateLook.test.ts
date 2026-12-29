import { describe, expect, it } from "vitest";
import { THEME_SPECS } from "../editor/storeThemes";
import { buildXsTemplates } from "../templates/xs/xsTemplates";
import { takeTemplateLook, takeXsShell, templateCatalogKey, templateStoreTheme, templateXsLook, withTemplateTheme, xsPreviewLook } from "./templateLook";

describe("the theme a template wears", () => {
  it("is read from its styles", () => {
    expect(templateStoreTheme({ themeSettings: { storeTheme: "warm" } })).toBe("warm");
  });

  it("is none for a template that brings none, or names something that is not a theme", () => {
    for (const styles of [undefined, null, {}, { primaryColor: "#7C2D12" }, { themeSettings: {} }, { themeSettings: { storeTheme: "original" } }, { themeSettings: { storeTheme: "neon" } }, { themeSettings: "warm" }]) {
      expect(templateStoreTheme(styles)).toBeNull();
    }
  });

  it("is none for every template written here: each wears its own look instead", () => {
    // The merchants' stores wear another look's header.
    const HEADER_OF: Record<string, string> = { "xs-25": "23", "xs-26": "15" };
    for (const template of buildXsTemplates()) {
      expect(templateStoreTheme(template.version.globalStyles), template.key).toBeNull();
      expect(templateXsLook(template.version.globalStyles), template.key).toBe(HEADER_OF[template.key.slice(0, 5)] ?? template.key.slice(3, 5));
    }
  });
});

describe("the look a template's preview is drawn in", () => {
  const asked = { primaryColor: "#7C2D12" };

  it("is the template's theme with the theme's own two accents, whatever was asked for", () => {
    const { light, dark } = THEME_SPECS.classic.palette;
    const classic = { storeTheme: "classic", primaryColor: light.accent, primaryColorDark: dark.accent };
    const styles = { primaryColor: "#7C2D12", themeSettings: { storeTheme: "classic" } };
    expect(withTemplateTheme(asked, styles)).toEqual(classic);
    // A store with a look of its own asks for nothing: the template is still shown as itself.
    expect(withTemplateTheme(null, styles)).toEqual(classic);
  });

  it("is the look asked for, or none, when the template brings no theme", () => {
    expect(withTemplateTheme(asked, { primaryColor: "#7C2D12" })).toBe(asked);
    expect(withTemplateTheme(null, { primaryColor: "#7C2D12" })).toBeNull();
  });

  it("is the look asked for for every template written here, none of which brings a theme", () => {
    for (const template of buildXsTemplates()) {
      expect(withTemplateTheme(asked, template.version.globalStyles), template.key).toBe(asked);
    }
  });
});

describe("the whole look an imported template's preview is drawn in", () => {
  const worn = { themeSettings: { xsLook: "15", primaryColor: "#15607A", header: { menu: [{ label: "Sinks", href: "/products" }] } }, logoUrl: null };

  it("is the template's header, footer and colour, not those of the look the store wears", () => {
    for (const template of buildXsTemplates()) {
      const styles = template.version.globalStyles as Record<string, unknown>;
      const settings = styles.themeSettings as Record<string, unknown>;
      const drawn = xsPreviewLook(worn, styles)!;
      expect(drawn.shell.xsLook, template.key).toBe(settings.xsLook);
      expect(drawn.shell.tokens, template.key).toEqual(settings.xsTokens ?? null);
      expect(drawn.theme.primaryColor?.toLowerCase(), template.key).toBe(String(styles.primaryColor).toLowerCase());
      if ((settings.header as Record<string, unknown>)?.menu) expect(JSON.stringify(drawn.shell.header.menu), template.key).not.toContain("Sinks");
    }
  });

  it("is left to the theme for a template that brings no header of its own", () => {
    expect(xsPreviewLook(worn, { primaryColor: "#7C2D12" })).toBeNull();
  });
});

describe("a store taking a template's look", () => {
  const styles = { primaryColor: "#1F3A5F", themeSettings: { storeTheme: "classic", footer: { layout: "rich" } } };

  it("takes the theme and the fuller footer, and the colour marked as the template's", () => {
    expect(takeTemplateLook({}, styles, "#1F3A5F")).toEqual({
      storeTheme: "classic",
      footer: { layout: "rich" },
      primaryColor: "#1F3A5F",
      primaryColorSource: "template",
    });
  });

  it("keeps what the store already wrote in its footer and everything the template does not name", () => {
    const current = { productCountdownHours: 6, footer: { text: "Open every day", groups: [{ title: "Help", links: [] }] }, header: { sticky: false } };
    expect(takeTemplateLook(current, styles, "#1F3A5F")).toEqual({
      productCountdownHours: 6,
      header: { sticky: false },
      footer: { text: "Open every day", groups: [{ title: "Help", links: [] }], layout: "rich" },
      storeTheme: "classic",
      primaryColor: "#1F3A5F",
      primaryColorSource: "template",
    });
    // The store's own settings are not written into.
    expect(current.footer).not.toHaveProperty("layout");
  });

  it("takes the colour alone from a template with no look in its styles", () => {
    for (const plain of [{ primaryColor: "#7C2D12" }, { primaryColor: "#7C2D12", themeSettings: "warm" }, undefined]) {
      expect(takeTemplateLook({ fontFamily: "modern" }, plain, "#7C2D12")).toEqual({ fontFamily: "modern", primaryColor: "#7C2D12", primaryColorSource: "template" });
    }
  });
});

describe("a store taking a merchant's store as its template", () => {
  const of = (key: string) => buildXsTemplates().find((template) => template.key === key)!;

  it("wears its colour as its own, so sections of another look follow it", () => {
    const nare = of("xs-25").version.globalStyles;
    const taken = takeXsShell({ primaryColor: "#111111", primaryColorSource: "template", storeTheme: "classic" }, nare, "#6B1229");
    expect(taken).toMatchObject({ xsLook: "23", primaryColor: "#6B1229" });
    expect(taken).not.toHaveProperty("primaryColorSource");
    expect(taken).not.toHaveProperty("storeTheme");
    // Any other template's colour stays marked as the template's.
    expect(takeXsShell({}, of("xs-23").version.globalStyles, "#1D1B18").primaryColorSource).toBe("template");
  });

  it("brings its own sample products, not those of the look whose header it wears", () => {
    expect(templateCatalogKey(of("xs-25").version.globalStyles)).toBe("25");
    expect(templateCatalogKey(of("xs-26-ar").version.globalStyles)).toBe("26");
    expect(templateCatalogKey(of("xs-23").version.globalStyles)).toBe("23");
    expect(templateCatalogKey(undefined)).toBeNull();
  });
});
