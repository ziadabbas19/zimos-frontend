import type { ApiClient, BusinessType, WebsitePage, WebsiteTemplateSummary, Workspace } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { saveThemeSettingsPatch } from "@/lib/themeSettingsSave";
import { takeXsShell, templateColour, templateXsLook } from "./templateLook";
import { starterProducts } from "./starterProducts";
import { addXsCatalog } from "./xsCatalog";

/**
 * What a new store opens with: the template of its trade with products of its
 * trade on it, published with the store, so its address never shows the bare
 * stand-in page or an empty shop while the merchant is still setting up.
 *
 * Nobody has read these pages yet when they go live, so they carry none of
 * the template's sample claims: no free shipping, discounts, returns, branch
 * address, opening hours, customer reviews or articles, and never the
 * template's own logo. What is left is its pictures, plain words and links to
 * the shop. The whole template is still in the gallery.
 *
 * The products are samples (backend: catalog/sampleProducts.js): a shopper sees
 * them and can't order one, since the store does not have it.
 */

type Language = "en" | "ar";
type Props = Record<string, unknown>;

/** A band of the template's home page that stays, and what it says instead where its own words promise something. */
interface Band {
  type: string;
  /** Laid over the band's own settings; `items` go over its own one by one, and it keeps as many as are given. */
  words?: Record<Language, Props>;
}

export interface Starter {
  /** The template's name on the console, in English; its Arabic copy adds « عربي». */
  template: string;
  bands: readonly Band[];
}

const GENERAL_PICTURES = ["/xs/02/img-grid-1.jpg", "/xs/03/cat-item3.jpg", "/xs/03/banner-image-6.jpg"];
const BEAUTY_PICTURES = ["/xs/04/category-1.jpg", "/xs/04/category-4.jpg", "/xs/04/category-5.jpg", "/xs/04/insta-5.jpg", "/xs/04/discount.jpg"];
const ACCESSORIES_PICTURES = ["/xs/03/cat-item3.jpg", "/xs/05/banner-2.jpg", "/xs/05/banner-3.jpg"];
const KIDS_PICTURES = ["/xs/06/products/p02.jpg", "/xs/06/products/p05.jpg", "/xs/06/cat-3.jpg"];

const pictured = (pictures: string[], titles: string[], texts: string[] = []) =>
  pictures.map((image, i) => ({ image, title: titles[i], text: texts[i] ?? "", href: "/products" }));

const PRODUCTS: Band = { type: "xs_products", words: { en: { heading: "Our products" }, ar: { heading: "منتجاتنا" } } };

/** The one closest to any shop: for "other", and for a merchant who did not say. */
const GENERAL: Starter = {
  template: "XS 03",
  bands: [
    {
      type: "xs_banners",
      words: {
        en: { heading: "Welcome to our store", text: "", items: pictured(GENERAL_PICTURES, ["For your home", "To take along", "To wear"]) },
        ar: { heading: "أهلًا بك في متجرنا", text: "", items: pictured(GENERAL_PICTURES, ["لبيتك", "لمشاويرك", "لإطلالتك"]) },
      },
    },
    PRODUCTS,
  ],
};

/** A trade with no store of its own among the templates takes the closest one: its pictures, its products. */
const BY_TRADE: Partial<Record<BusinessType, Starter>> = {
  fashion: {
    template: "XS 01",
    bands: [{ type: "xs_slider" }, { type: "xs_banners" }, { type: "xs_products" }],
  },
  accessories: {
    template: "XS 05",
    bands: [
      {
        type: "xs_banners",
        words: { en: { items: pictured(ACCESSORIES_PICTURES, ["Bags", "Sunglasses", "Shoes"]) }, ar: { items: pictured(ACCESSORIES_PICTURES, ["حقائب", "نظارات", "أحذية"]) } },
      },
      PRODUCTS,
    ],
  },
  electronics: {
    template: "XS 15",
    bands: [
      { type: "xs_banners" },
      { type: "xs_products" },
      { type: "xs_split", words: { en: { heading: "New collection", text: "" }, ar: { heading: "تشكيلة جديدة", text: "" } } },
    ],
  },
  beauty: {
    template: "XS 04",
    bands: [
      {
        type: "xs_banners",
        words: { en: { items: pictured(BEAUTY_PICTURES, ["For her", "Beauty", "Accessories", "Hand care", "Every day"]) }, ar: { items: pictured(BEAUTY_PICTURES, ["لإطلالتها", "العناية والجمال", "إكسسوارات", "العناية باليدين", "لكل يوم"]) } },
      },
      PRODUCTS,
    ],
  },
  // Its page sells a software: only its welcome stays, with one of its own photos.
  services: {
    template: "XS 22",
    bands: [
      {
        type: "xs_hero",
        words: {
          en: { heading: "How can we help you?", text: "Pick the service you need.", image: "/xs/23/story.jpg", buttonLabel: "See our services", button2Label: "", button2Href: "" },
          ar: { heading: "كيف نساعدك؟", text: "اختر الخدمة التي تحتاج إليها.", image: "/xs/23/story.jpg", buttonLabel: "شاهد خدماتنا", button2Label: "", button2Href: "" },
        },
      },
      { type: "xs_products", words: { en: { heading: "Our services" }, ar: { heading: "خدماتنا" } } },
    ],
  },
  // Its three small banners stay out: their names lie on the pictures and can't be read without the discounts under them.
  food: {
    template: "XS 07",
    bands: [
      { type: "xs_hero", words: { en: { heading: "Fresh fruit and vegetables", text: "" }, ar: { heading: "خضار وفاكهة طازجة", text: "" } } },
      PRODUCTS,
      { type: "xs_split", words: { en: { heading: "Fruit for every day", text: "", buttonLabel: "Shop now" }, ar: { heading: "فاكهة لكل يوم", text: "", buttonLabel: "تسوّق الآن" } } },
    ],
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
  },
  kids: {
    template: "XS 06",
    bands: [
      {
        type: "xs_banners",
        words: { en: { items: pictured(KIDS_PICTURES, ["Boys", "Girls", "Little ones"]) }, ar: { items: pictured(KIDS_PICTURES, ["أولاد", "بنات", "الصغار"]) } },
      },
      PRODUCTS,
    ],
  },
  sports: {
    template: "XS 08",
    bands: [
      {
        type: "xs_hero",
        words: {
          en: { heading: "Ready for your next run", text: "Shoes for training and for every day." },
          ar: { heading: "جاهز لتمرينك القادم", text: "أحذية للتمرين ولكل يوم." },
        },
      },
      { type: "xs_banners", words: { en: { items: [{ title: "Running" }, { title: "Training" }, { title: "Every day" }] }, ar: { items: [{ title: "للجري" }, { title: "للتمرين" }, { title: "لكل يوم" }] } } },
      PRODUCTS,
    ],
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
    const own = props.items as Props[];
    next.items = (words.items as Props[]).map((item, i) => ({ ...own[i], ...item }));
  }
  return next;
}

/** The template's home page with only the starter's bands, in the template's order. */
export function starterHome(tree: unknown, starter: Starter, language: Language): Tree {
  const home = structuredClone(tree) as Tree;
  // A template may have more than one band of a type: the first is the starter's.
  const left = new Set(starter.bands);
  const sections = (home.sections ?? []).filter((section) => {
    const elements = (section.rows ?? []).flatMap((row) => (row.columns ?? []).flatMap((column) => column.elements ?? []));
    let kept = elements.length > 0;
    for (const element of elements) {
      const band = [...left].find((one) => one.type === element.type);
      if (!band) {
        kept = false;
        continue;
      }
      left.delete(band);
      if (band.words) element.props = worded(element.props ?? {}, band.words[language]);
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
 * The sample products come first, so the store never opens on an empty shop; a
 * store whose products could not be made still opens on its pages.
 */
export async function startStore(workspace: Workspace, trade: BusinessType | null | undefined, { publish }: { publish: boolean }): Promise<Workspace | null> {
  const client: ApiClient = apiClient;
  const starter = starterFor(trade);
  const language = languageOf(workspace);
  const template = starterTemplate(await client.listWebsiteTemplates(), starter, language);
  if (!template) return null;
  const { globalStyles } = await client.getWebsiteTemplate(template.id);
  if (!templateXsLook(globalStyles)) return null;

  // A shop shows its newest product first, so the last of the list is made first.
  const catalog = starterProducts(trade);
  const samples = addXsCatalog(workspace.id, { ...catalog, products: [...catalog.products].reverse() }, undefined, language, { sample: true, atOnce: 4 }).catch(() => undefined);
  const { website, pages } = await client.createWebsite(workspace.id, { name: workspace.name, templateVersionId: template.templateVersionId });
  const home = pages.find((page: WebsitePage) => page.path === "/");
  if (!home) return null;
  await client.updateWebsitePage(workspace.id, website.id, home.id, { draftData: starterHome(home.draftData, starter, language) as NonNullable<WebsitePage["draftData"]> });
  // About, contact and services hold a sample address, team and hours.
  await Promise.all(pages.filter((page) => page.id !== home.id).map((page) => client.deletePage(workspace.id, website.id, page.id)));
  const saved = await saveThemeSettingsPatch(workspace.id, (current) => ({ themeSettings: starterLook(current, globalStyles, language) }));
  await samples;
  if (publish) await client.publishWebsite(workspace.id, website.id);
  return saved;
}
