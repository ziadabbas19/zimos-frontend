import type { ApiClient, BusinessType, WebsitePage, WebsiteTemplateSummary, Workspace } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { saveThemeSettingsPatch } from "@/lib/themeSettingsSave";
import { takeXsShell, templateCatalogKey, templateColour, templateXsLook } from "./templateLook";
import { addXsCatalog, xsCatalogOf } from "./xsCatalog";

/**
 * What a new store opens with: the template of its trade, published with the
 * store, so its address never shows the bare stand-in page while the merchant
 * is still choosing a design.
 *
 * Nobody has read these pages yet when they go live, so they carry none of
 * the template's sample claims: no free shipping, discounts, returns, branch
 * address, opening hours, customer reviews or articles, and never the
 * template's own logo. What is left is its pictures, plain words and links to
 * the shop. The whole template is still in the gallery.
 */

type Language = "en" | "ar";
type Props = Record<string, unknown>;

/** A band of the template's home page that stays, and what it says instead where its own words promise something. */
interface Band {
  type: string;
  /** Which of the page's bands of that type, from 0. */
  nth?: number;
  /** Laid over the band's own settings; `items` go over its items one by one. */
  words?: Record<Language, Props>;
}

export interface Starter {
  /** The template's name on the console, in English; its Arabic copy adds « عربي». */
  template: string;
  bands: readonly Band[];
  /** Its sample products are of this trade, so they come along as drafts. */
  samples: boolean;
}

const plainItems = (titles: string[]) => titles.map((title) => ({ title, text: "" }));

const FASHION: Starter = {
  template: "XS 01",
  bands: [{ type: "xs_slider" }, { type: "xs_banners" }, { type: "xs_products" }],
  samples: true,
};

/** A trade with no template of its own, or one the merchant did not say. */
const GENERAL: Starter = {
  template: "XS 03",
  bands: [
    {
      type: "xs_banners",
      words: {
        en: { heading: "Welcome to our store", text: "", items: plainItems(["New in", "Our picks", "This season"]) },
        ar: { heading: "أهلًا بك في متجرنا", text: "", items: plainItems(["وصل حديثًا", "مختاراتنا", "تشكيلة الموسم"]) },
      },
    },
    { type: "xs_products" },
    { type: "xs_split", words: { en: { heading: "Our collection", text: "" }, ar: { heading: "تشكيلتنا", text: "" } } },
  ],
  samples: false,
};

const BY_TRADE: Partial<Record<BusinessType, Starter>> = {
  fashion: FASHION,
  electronics: {
    template: "XS 15",
    bands: [
      { type: "xs_banners" },
      { type: "xs_products" },
      { type: "xs_split", words: { en: { heading: "New collection", text: "" }, ar: { heading: "تشكيلة جديدة", text: "" } } },
    ],
    samples: true,
  },
  // Its three small banners stay out: their names lie on the pictures and can't be read without the discounts under them.
  food: {
    template: "XS 07",
    bands: [
      { type: "xs_hero", words: { en: { heading: "Fresh fruit and vegetables", text: "" }, ar: { heading: "خضار وفاكهة طازجة", text: "" } } },
      { type: "xs_products", words: { en: { heading: "Our products" }, ar: { heading: "منتجاتنا" } } },
      { type: "xs_split", words: { en: { heading: "Fruit for every day", text: "", buttonLabel: "Shop now" }, ar: { heading: "فاكهة لكل يوم", text: "", buttonLabel: "تسوّق الآن" } } },
    ],
    samples: true,
  },
  home: {
    template: "XS 02",
    bands: [
      {
        type: "xs_hero",
        words: {
          en: { heading: "Furniture for your home", text: "", button2Label: "", button2Href: "" },
          ar: { heading: "أثاث لبيتك", text: "", button2Label: "", button2Href: "" },
        },
      },
      { type: "xs_showcase", words: { en: { heading: "Our products", text: "" }, ar: { heading: "منتجاتنا", text: "" } } },
      { type: "xs_split", words: { en: { heading: "For every room", text: "", points: [] }, ar: { heading: "لكل غرفة في بيتك", text: "", points: [] } } },
    ],
    samples: true,
  },
  sports: {
    template: "XS 16",
    bands: [{ type: "xs_slider" }, { type: "xs_banners" }, { type: "xs_products", nth: 1 }, { type: "xs_hero" }],
    samples: true,
  },
};

export function starterFor(trade: BusinessType | null | undefined): Starter {
  return (trade && BY_TRADE[trade]) || GENERAL;
}

/** The console's copy of the starter's template in the store's language. */
export function starterTemplate(templates: readonly WebsiteTemplateSummary[], starter: Starter, language: Language): WebsiteTemplateSummary | undefined {
  const name = language === "ar" ? `${starter.template} عربي` : starter.template;
  return templates.find((template) => template.name.trim() === name && template.tags?.includes("xs"));
}

interface Tree {
  sections?: Array<{ rows?: Array<{ columns?: Array<{ elements?: Array<{ type: string; props?: Props }> }> }> }>;
}

function worded(props: Props, words: Props): Props {
  const next = { ...props, ...words };
  if (Array.isArray(props.items) && Array.isArray(words.items)) {
    const theirs = words.items as Props[];
    next.items = (props.items as Props[]).map((item, i) => ({ ...item, ...theirs[i] }));
  }
  return next;
}

/** The template's home page with only the starter's bands, in the template's order. */
export function starterHome(tree: unknown, starter: Starter, language: Language): Tree {
  const home = structuredClone(tree) as Tree;
  const met = new Map<string, number>();
  const sections = (home.sections ?? []).filter((section) => {
    const elements = (section.rows ?? []).flatMap((row) => (row.columns ?? []).flatMap((column) => column.elements ?? []));
    let kept = elements.length > 0;
    for (const element of elements) {
      const nth = met.get(element.type) ?? 0;
      met.set(element.type, nth + 1);
      const band = starter.bands.find((one) => one.type === element.type && (one.nth ?? 0) === nth);
      if (!band) kept = false;
      else if (band.words) element.props = worded(element.props ?? {}, band.words[language]);
    }
    return kept;
  });
  return { ...home, sections };
}

const LINKS = {
  en: { home: "Home", shop: "Shop", help: "Help", cart: "Cart", track: "Track your order" },
  ar: { home: "الرئيسية", shop: "المتجر", help: "المساعدة", cart: "سلة التسوق", track: "تتبّع طلبك" },
};

/** The look the store takes: the template's, under the store's own name, with links only to pages it has. */
export function starterLook(current: Props, globalStyles: Props, language: Language): Props {
  const t = LINKS[language];
  const taken = takeXsShell(current, globalStyles, templateColour(globalStyles.primaryColor));
  const header = (taken.header ?? {}) as Props;
  const footer = (taken.footer ?? {}) as Props;
  const menu = [
    { label: t.home, href: "/", kind: "home" },
    { label: t.shop, href: "/products", kind: "url" },
  ];
  return {
    ...taken,
    header: {
      ...header,
      announcement: { enabled: false, text: "" },
      menu,
      zones: { ...((header.zones ?? {}) as Props), notice: [], links: [{ id: "track", type: "track" }] },
      logo: { ...((header.logo ?? {}) as Props), template: false },
    },
    footer: {
      ...footer,
      groups: [
        { title: t.shop, links: menu },
        {
          title: t.help,
          links: [
            { label: t.track, href: "/track", kind: "track" },
            { label: t.cart, href: "/cart", kind: "cart" },
          ],
        },
      ],
      text: "",
      logo: { ...((footer.logo ?? {}) as Props), template: false },
    },
  };
}

const languageOf = (workspace: Workspace): Language => (workspace.defaultLocale?.toLowerCase().startsWith("en") ? "en" : "ar");

/**
 * Gives a store just made its first site. Only published when `publish` says
 * the store may (a draft store, or an account not confirmed yet, would be met
 * by a dialog it did not ask for); otherwise it waits in the store editor.
 * Resolves to the store as saved with its look, or null when the console has
 * no such template. A step that fails leaves the site unpublished.
 *
 * The sample products follow on their own, as drafts: the merchant finds them
 * in the catalogue, and no shopper can order a thing that does not exist.
 */
export async function startStore(workspace: Workspace, trade: BusinessType | null | undefined, { publish }: { publish: boolean }): Promise<Workspace | null> {
  const client: ApiClient = apiClient;
  const starter = starterFor(trade);
  const language = languageOf(workspace);
  const template = starterTemplate(await client.listWebsiteTemplates(), starter, language);
  if (!template) return null;
  const { globalStyles } = await client.getWebsiteTemplate(template.id);
  if (!templateXsLook(globalStyles)) return null;

  const { website, pages } = await client.createWebsite(workspace.id, { name: workspace.name, templateVersionId: template.templateVersionId });
  const home = pages.find((page: WebsitePage) => page.path === "/");
  if (!home) return null;
  await client.updateWebsitePage(workspace.id, website.id, home.id, { draftData: starterHome(home.draftData, starter, language) as NonNullable<WebsitePage["draftData"]> });
  // About, contact and services hold a sample address, team and hours.
  await Promise.all(pages.filter((page) => page.id !== home.id).map((page) => client.deletePage(workspace.id, website.id, page.id)));
  const saved = await saveThemeSettingsPatch(workspace.id, (current) => ({ themeSettings: starterLook(current, globalStyles, language) }));
  if (publish) await client.publishWebsite(workspace.id, website.id);

  const catalog = starter.samples ? xsCatalogOf(templateCatalogKey(globalStyles)) : null;
  if (catalog) void addXsCatalog(workspace.id, catalog, undefined, language, "draft").catch(() => undefined);
  return saved;
}
