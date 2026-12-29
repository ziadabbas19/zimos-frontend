/**
 * Starting page content for a funnel step, by step type.
 *
 * A step's `builderData` is the same page tree the website editor writes
 * (backend funnelGraph.validateStepData -> pages/pageTree.validatePageTree), so
 * these trees are built only from element types on that allowlist, with each
 * element's props laid over the website editor's own defaults (ELEMENT_SPECS)
 * — a section added here edits exactly like one added from the block library.
 *
 * The copy is written AT the merchant ("Write here…" / "اكتب هنا…"), the same
 * rule as the website editor's ready-made sections: no prices, no ratings, no
 * delivery times, no guarantees, no invented reviews. Anything that would be a
 * promise on the store's behalf is left for the merchant to write.
 *
 * Buttons carry no link on purpose: the funnel runtime decides where a step
 * goes next (edges), and the storefront renders a button without a link as
 * plain content rather than a dead anchor.
 */
import type { PageElement, PageElementType, PageSection, PageTree } from "@store-builder/api-client";
import type { Locale } from "@/i18n/LocaleContext";
import { ELEMENT_SPECS } from "../website/editor/blocks";
import { singleProductExamples, singleProductSections, singleProductTitles } from "../website/templates/singleProduct";
import { band, buildPage, col, custom, el, row, type SectionDraft } from "../website/templates/templateTree";
import type { UiStepType } from "./funnelAdapter";

/**
 * Alternative starting pages for one step type. "single-product" is the
 * one-product page of the store template of the same name, laid out in columns
 * and written once for both (website/templates/singleProduct.ts). "simple" is
 * the one-column page a landing step started with before the one-product page;
 * "blue" is the dark blue landing of the store template "Services" (look 22).
 */
export type StepPageVariant = "blue" | "bundle" | "simple" | "single-product";

type ElementSpec = [PageElementType, Record<string, unknown>?];

interface SectionSpec {
  id: string;
  settings?: Record<string, unknown>;
  elements: ElementSpec[];
}

/**
 * Deterministic ids ("fs-<section>…"): unique inside one tree, and never the
 * shape the block library mints (`<preset>-<random>`), so a section the
 * merchant adds later can't collide with one of these.
 */
function buildSection({ id, settings, elements }: SectionSpec): PageSection {
  const base = `fs-${id}`;
  const els: PageElement[] = elements.map(([type, content], i) => ({
    id: `${base}-e${i + 1}`,
    type,
    props: { ...ELEMENT_SPECS[type].defaultProps, ...content },
  }));
  const section: PageSection = {
    id: base,
    type: "section",
    rows: [{ id: `${base}-r`, type: "row", columns: [{ id: `${base}-c`, type: "column", span: 12, elements: els }] }],
  };
  if (settings) section.settings = { ...settings };
  return section;
}

function tree(sections: SectionSpec[]): PageTree {
  return { version: 1, sections: sections.map(buildSection) };
}

// --------------------------------------------------------------- copy --

const COPY = {
  en: {
    heroTitle: "Write your product's name and the one thing it does best",
    heroText: "Two lines: who it's for and the problem it solves.",
    orderNow: "Order now",
    productTitle: "",
    benefitsTitle: "Why you'll like it",
    benefits: ["Write the first benefit", "Write the second benefit", "Write the third benefit"],
    faqTitle: "Questions before you order",
    faq: [
      { q: "Write here how payment works", a: "For example, whether the customer pays in cash when the order arrives." },
      { q: "Write here how and when you deliver", a: "Only write what you can actually keep to." },
      { q: "Write here your exchange or return policy", a: "Write your own policy, in your own words." },
    ],
    // The one-product page (landing and sales): each part does one job.
    statement: "Write one sentence that says why this product exists.",
    details: [
      { title: "Write the first detail", text: "What the shopper sees here, and what it does for them." },
      { title: "Write the second detail", text: "The material, a pocket, a seam: something they can check in the photo." },
      { title: "Write the third detail", text: "How it fits, how it is used, or how it is cared for." },
    ],
    // The blue landing.
    blueReasonsTitle: "Write what makes this product worth ordering",
    blueReasonsText: "One line that sums up the four points below.",
    blueReasons: [
      { title: "First reason", text: "Write it in one or two lines." },
      { title: "Second reason", text: "Something the shopper can check for themselves." },
      { title: "Third reason", text: "What it saves them, or what it makes easier." },
      { title: "Fourth reason", text: "How you look after them once the order is placed." },
    ],
    blueStepsTitle: "How to order",
    blueSteps: [
      { title: "Choose", text: "Pick what suits you on this page." },
      { title: "Confirm", text: "Write your name, phone number and address." },
      { title: "Receive", text: "Write here how the order reaches the shopper and how they pay." },
    ],
    closingText: "Write the last line before the order. For example, how they pay and who calls to confirm.",
    storyText: "Tell the product's story here: what it is, what it's made of, and how it's used. Keep it short and honest.",
    bundleTitle: "Write the bundle's name here",
    bundleText: "Explain in one line what's inside the bundle and any conditions on it. The price comes from your offer.",
    bundleProducts: "What's in the bundle",
    optInTitle: "Write here what the visitor gets for leaving their details",
    optInText: "One line on what happens after they sign up.",
    optInForm: "Leave your details",
    optInSubmit: "Send",
    checkoutTitle: "Confirm your order",
    checkoutText: "Write here how payment and confirmation work. For example, cash on delivery and a call to confirm the order.",
    checkoutCart: "Your order",
    checkoutReassure: "Write here who to contact if something in the order is wrong.",
    upsellTitle: "Write the extra offer in one line",
    upsellText: "Explain why it goes with what they just ordered. The price shown comes from the offer you pick for this step.",
    upsellNote: "Write a short line reminding them their first order is already placed, whatever they choose here.",
    downsellTitle: "Write a smaller or simpler alternative here",
    downsellText: "Offer something lighter for customers who said no to the previous offer. The price comes from this step's offer.",
    thanksTitle: "Write a thank-you line here",
    thanksText: "Tell the customer what happens next. For example, when you'll call to confirm and how delivery works.",
    // No longer on a new page; kept so that a page made with it still counts as not written yet.
    thanksSteps: ["Write the first thing that happens after ordering", "Write the second", "Write how to reach you"],
    backToStore: "Back to the store",
    customTitle: "Write this page's title",
    customText: "Write this page's content.",
  },
  ar: {
    heroTitle: "اكتب هنا اسم المنتج وأهم ما يقدّمه",
    heroText: "في سطرين: لمن هذا المنتج وما المشكلة التي يحلّها.",
    orderNow: "اطلب الآن",
    productTitle: "",
    benefitsTitle: "لماذا ستحبّه",
    benefits: ["اكتب الميزة الأولى", "اكتب الميزة الثانية", "اكتب الميزة الثالثة"],
    faqTitle: "أسئلة قبل الطلب",
    faq: [
      { q: "اكتب هنا طريقة الدفع", a: "مثلًا: هل يدفع العميل نقدًا عند استلام الطلب أم لا." },
      { q: "اكتب هنا كيف ومتى يتم التوصيل", a: "اكتب فقط ما يمكنك الالتزام به فعلًا." },
      { q: "اكتب هنا سياسة الاستبدال أو الاسترجاع", a: "اكتب سياستك أنت، بكلماتك أنت." },
    ],
    statement: "اكتب جملة واحدة تقول لماذا صُنع هذا المنتج.",
    details: [
      { title: "اكتب التفصيلة الأولى", text: "ما الذي يراه العميل هنا، وبماذا يفيده." },
      { title: "اكتب التفصيلة الثانية", text: "الخامة أو الجيب أو الخياطة: شيء يستطيع أن يتأكد منه في الصورة." },
      { title: "اكتب التفصيلة الثالثة", text: "كيف يكون مقاسه، أو كيف يُستخدم، أو كيف يُعتنى به." },
    ],
    blueReasonsTitle: "اكتب ما الذي يجعل هذا المنتج يستحق الطلب",
    blueReasonsText: "سطر واحد يلخص النقاط الأربع التالية.",
    blueReasons: [
      { title: "السبب الأول", text: "اكتبه في سطر أو سطرين." },
      { title: "السبب الثاني", text: "شيء يستطيع العميل أن يتأكد منه بنفسه." },
      { title: "السبب الثالث", text: "ما الذي يوفّره عليه، أو يسهّله له." },
      { title: "السبب الرابع", text: "كيف تهتم به بعد أن يطلب." },
    ],
    blueStepsTitle: "كيف تطلب",
    blueSteps: [
      { title: "اختر", text: "اختر ما يناسبك من هذه الصفحة." },
      { title: "أكّد", text: "اكتب اسمك ورقم هاتفك وعنوانك." },
      { title: "استلم", text: "اكتب هنا كيف يصل الطلب إلى العميل وكيف يدفع." },
    ],
    closingText: "اكتب آخر سطر قبل الطلب، مثلًا كيف يدفع العميل ومن يتصل به للتأكيد.",
    storyText: "احكِ هنا قصة المنتج: ما هو، ومِمَّ صُنع، وكيف يُستخدم. اجعلها قصيرة وصادقة.",
    bundleTitle: "اكتب هنا اسم الباقة",
    bundleText: "اشرح في سطر ما تتضمنه الباقة وما شروطها. يأتي السعر من العرض الخاص بك.",
    bundleProducts: "ماذا تتضمن الباقة",
    optInTitle: "اكتب هنا ما سيحصل عليه الزائر عندما يترك بياناته",
    optInText: "سطر واحد عمّا سيحدث بعد التسجيل.",
    optInForm: "اترك بياناتك",
    optInSubmit: "إرسال",
    checkoutTitle: "أكّد طلبك",
    checkoutText: "اكتب هنا كيف يتم الدفع والتأكيد، مثلًا الدفع عند الاستلام ومكالمة لتأكيد الطلب.",
    checkoutCart: "طلبك",
    checkoutReassure: "اكتب هنا بمن يتصل العميل إن كان في الطلب خطأ.",
    upsellTitle: "اكتب العرض الإضافي في سطر",
    upsellText: "اشرح لماذا يناسب ما طلبه للتو. يأتي السعر المعروض من العرض الذي ستختاره لهذه الخطوة.",
    upsellNote: "اكتب سطرًا قصيرًا يطمئنه أن طلبه الأول قد سُجّل، مهما اختار هنا.",
    downsellTitle: "اكتب هنا بديل أصغر أو أبسط",
    downsellText: "اعرض خيارًا أخف للعملاء الذين رفضوا العرض السابق. يأتي السعر من عرض هذه الخطوة.",
    thanksTitle: "اكتب هنا جملة شكر",
    thanksText: "أخبر العميل بما سيحدث بعد ذلك، مثلًا متى ستتصل به لتأكيد الطلب وكيف يتم التوصيل.",
    thanksSteps: ["اكتب أول ما يحدث بعد الطلب", "اكتب الأمر الثاني", "اكتب كيف يصل إليك العميل"],
    backToStore: "الرجوع للمتجر",
    customTitle: "اكتب عنوان هذه الصفحة",
    customText: "اكتب محتوى هذه الصفحة.",
  },
} satisfies Record<Locale, unknown>;

type Copy = (typeof COPY)["en"];

/** Lines a shopper can read as they are; every other line above is written to the merchant. */
const FINISHED_LINES: ReadonlySet<string> = new Set([
  "orderNow",
  "productTitle",
  "benefitsTitle",
  "faqTitle",
  "bundleProducts",
  "optInForm",
  "optInSubmit",
  "checkoutTitle",
  "checkoutCart",
  "backToStore",
  "blueStepsTitle",
] satisfies Array<keyof Copy>);

const textsIn = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(textsIn) : [];

/** The starters' example texts, both languages: a page that still holds one isn't written yet (starterText.ts). */
export const STARTER_EXAMPLES: ReadonlySet<string> = new Set([
  ...Object.values(COPY).flatMap((copy) =>
    Object.entries(copy)
      .filter(([line]) => !FINISHED_LINES.has(line))
      .flatMap(([, text]) => textsIn(text))
  ),
  ...singleProductExamples(),
]);

/** The opening headlines that stand for the product's name. */
export const STARTER_TITLES: ReadonlySet<string> = new Set([COPY.en.heroTitle, COPY.ar.heroTitle, ...singleProductTitles()]);

// -------------------------------------------------------------- pages --

function hero(c: Copy): SectionSpec {
  return {
    id: "hero",
    settings: { padding: "roomy" },
    elements: [
      ["heading", { text: c.heroTitle, level: 1 }],
      ["text", { text: c.heroText }],
      ["button", { label: c.orderNow, href: "", variant: "primary" }],
    ],
  };
}

function benefits(c: Copy): SectionSpec {
  return {
    id: "benefits",
    settings: { background: "paper" },
    elements: [
      ["heading", { text: c.benefitsTitle, level: 2 }],
      ["list", { title: "", items: c.benefits }],
    ],
  };
}

function faq(c: Copy): SectionSpec {
  return { id: "faq", elements: [["faq", { title: c.faqTitle, items: c.faq }]] };
}

function closingCta(c: Copy): SectionSpec {
  return { id: "cta", settings: { background: "primary-soft" }, elements: [["button", { label: c.orderNow, href: "", variant: "primary" }]] };
}

/** The step types that sell one product start with the one-product page. */
type OneProductStep = "landing" | "sales";

/**
 * One product, told in order: its photo beside its name, price, options and
 * the order button; one sentence; its details up close; the questions; and the
 * order button again, where the page ends. The photos, the description and the
 * price are the page's own product's, so the page looks finished before a word
 * is written, and changes when the product does. The close-ups are parts of
 * the first photo: a product with a single photo still gets all three.
 *
 * `lastCall` tells the store that the closing section holds the page's way on,
 * so it adds no "Continue" button under it (storefront lib/funnelLastCall).
 */
function oneProduct(c: Copy): SectionDraft[] {
  const order = (props?: Record<string, unknown>) => el("button", { label: c.orderNow, href: "", variant: "primary", ...props });
  const closeUp = (detail: Copy["details"][number], focusY: string) =>
    col(4, [
      el("image", { src: "", alt: "", ratio: "3:2", focusY, bindings: { src: "product.images[0]" } }),
      el("heading", { text: detail.title, level: 3 }),
      el("text", { text: detail.text }),
    ]);
  return [
    custom(
      "opening",
      [
        row(
          [
            col(7, [el("image_gallery" as PageElementType, { title: "", images: [], productId: "", thumbnails: "below", shape: "tall", fit: "whole" })]),
            col(
              5,
              [
                el("heading", { text: c.heroTitle, level: 1 }),
                el("price", { productId: "", showCompareAt: true, size: "large" }),
                el("text", { text: "", bindings: { text: "product.description" } }),
                el("variant_selector" as PageElementType, { title: "", productId: "", showPrice: false }),
                order({ wide: true }),
              ],
              { verticalAlign: "center" }
            ),
          ],
          { gap: "loose" }
        ),
      ],
      { padding: "compact" }
    ),
    custom("statement", [row([col(2, []), col(8, [el("heading", { text: c.statement, level: 2 })], { align: "center" }), col(2, [])])], { background: "raised", padding: "roomy" }),
    custom("details", [row([closeUp(c.details[0], "top"), closeUp(c.details[1], "center"), closeUp(c.details[2], "bottom")], { gap: "loose" })], { padding: "roomy" }),
    custom("faq", [row([col(4, [el("heading", { text: c.faqTitle, level: 2 })]), col(8, [el("faq", { title: "", items: c.faq })])], { gap: "loose" })], {
      background: "raised",
      padding: "roomy",
    }),
    custom(
      "closing",
      [
        row(
          [
            col(5, [el("image", { src: "", alt: "", ratio: "4:5", focusY: "top", bindings: { src: "product.images[0]" } })]),
            col(
              7,
              [
                el("heading", { text: "", level: 2, bindings: { text: "product.title" } }),
                el("text", { text: c.closingText }),
                el("price", { productId: "", showCompareAt: true, size: "large" }),
                order({ wide: true }),
              ],
              { verticalAlign: "center" }
            ),
          ],
          { gap: "loose" }
        ),
      ],
      { background: "ink", padding: "roomy", buttons: "contrast", lastCall: true }
    ),
  ];
}

/** The ground of look 22 (storefront app/xs-look-22.css), for the sections between its bands. */
const BLUE_GROUND = "#03010e";
const BLUE_LIGHT = "#4d36d0";

/**
 * The dark blue landing: the bands of the store template "Services" (look 22),
 * which carry their colours with them into any store. What the template says
 * about itself (its customers, its reviews, its dashboard's figures, other
 * companies' logos) stays out: the pictures are the product's own.
 */
function blue(c: Copy): SectionDraft[] {
  const look = "22";
  const icons = [1, 2, 3, 4].map((n) => `/xs/22/ico-${n}.svg`);
  const cards = (items: Array<{ title: string; text: string }>) => items.map((item, i) => ({ icon: "bag", image: icons[i], ...item }));
  return [
    band("xs_hero", {
      look,
      heading: c.heroTitle,
      text: "",
      image: "",
      buttonLabel: c.orderNow,
      buttonHref: "",
      button2Label: "",
      button2Href: "",
      // A product photo stands taller than the wide picture the template has here.
      imageWidth: 460,
      paddingBottom: 40,
      bindings: { text: "product.description", image: "product.images[0]" },
    }),
    custom(
      "price",
      [
        row([
          col(
            12,
            [
              el("price", { productId: "", showCompareAt: true, size: "large" }),
              el("variant_selector" as PageElementType, { title: "", productId: "", showPrice: false }),
            ],
            { layout: "inline", justify: "center", itemGap: "loose" }
          ),
        ]),
      ],
      { backgroundColor: BLUE_GROUND, padding: "normal", buttons: "contrast" }
    ),
    band("xs_features", { look, heading: c.blueReasonsTitle, text: c.blueReasonsText, image: "", items: cards(c.blueReasons) }, "reasons"),
    band("xs_features", { look, heading: c.blueStepsTitle, text: "", image: "", items: cards(c.blueSteps) }, "steps"),
    custom("faq", [row([col(4, [el("heading", { text: c.faqTitle, level: 2 })]), col(8, [el("faq", { title: "", items: c.faq })])], { gap: "loose" })], {
      backgroundColor: BLUE_GROUND,
      padding: "roomy",
    }),
    custom(
      "closing",
      [
        row(
          [
            col(5, [el("image", { src: "", alt: "", ratio: "4:5", focusY: "top", bindings: { src: "product.images[0]" } })]),
            col(
              7,
              [
                el("heading", { text: "", level: 2, bindings: { text: "product.title" } }),
                el("text", { text: c.closingText }),
                el("price", { productId: "", showCompareAt: true, size: "large" }),
                el("button", { label: c.orderNow, href: "", variant: "primary", wide: true }),
              ],
              { verticalAlign: "center" }
            ),
          ],
          { gap: "loose" }
        ),
      ],
      { backgroundColor: BLUE_LIGHT, padding: "roomy", buttons: "contrast", lastCall: true }
    ),
  ];
}

const PAGES: Record<Exclude<UiStepType, OneProductStep>, (c: Copy) => SectionSpec[]> = {
  // An advertorial: a headline, the story, and one button that moves on.
  article: (c) => [hero(c), { id: "story", elements: [["rich_text", { text: c.storyText }]] }, benefits(c), closingCta(c)],
  opt_in: (c) => [
    {
      id: "optin",
      settings: { padding: "roomy" },
      elements: [
        ["heading", { text: c.optInTitle, level: 1 }],
        ["text", { text: c.optInText }],
        ["form", { title: c.optInForm, submitLabel: c.optInSubmit }],
      ],
    },
  ],
  checkout: (c) => [
    {
      id: "checkout",
      elements: [
        ["heading", { text: c.checkoutTitle, level: 1 }],
        ["text", { text: c.checkoutText }],
        ["cart", { title: c.checkoutCart }],
      ],
    },
    { id: "help", settings: { background: "paper", padding: "compact" }, elements: [["text", { text: c.checkoutReassure }]] },
  ],
  // The storefront draws the offer itself under these pages (photo, price, yes and no): a product card here would show it twice.
  upsell: (c) => [
    {
      id: "offer",
      settings: { background: "primary-soft", padding: "roomy" },
      elements: [
        ["heading", { text: c.upsellTitle, level: 1 }],
        ["text", { text: c.upsellText }],
      ],
    },
    { id: "note", settings: { padding: "compact" }, elements: [["text", { text: c.upsellNote }]] },
  ],
  downsell: (c) => [
    {
      id: "offer",
      settings: { background: "paper", padding: "roomy" },
      elements: [
        ["heading", { text: c.downsellTitle, level: 1 }],
        ["text", { text: c.downsellText }],
      ],
    },
    { id: "note", settings: { padding: "compact" }, elements: [["text", { text: c.upsellNote }]] },
  ],
  // The storefront puts the order, what happens next and the way back to the store under this page.
  thank_you: (c) => [
    {
      id: "thanks",
      settings: { padding: "roomy" },
      elements: [
        ["heading", { text: c.thanksTitle, level: 1 }],
        ["text", { text: c.thanksText }],
      ],
    },
  ],
  custom: (c) => [
    {
      id: "content",
      elements: [
        ["heading", { text: c.customTitle, level: 1 }],
        ["text", { text: c.customText }],
      ],
    },
  ],
};

const VARIANTS: Record<Exclude<StepPageVariant, "single-product" | "blue">, (c: Copy) => SectionSpec[]> = {
  simple: (c) => [
    hero(c),
    { id: "product", elements: [["product_card", { title: c.productTitle, productId: "", showPrice: true, showBuyButton: false }]] },
    benefits(c),
    faq(c),
    closingCta(c),
  ],
  // Bundle landing: the products that make up the bundle, shown as a grid the
  // merchant points at their own featured products.
  bundle: (c) => [
    {
      id: "hero",
      settings: { padding: "roomy" },
      elements: [
        ["heading", { text: c.bundleTitle, level: 1 }],
        ["text", { text: c.bundleText }],
        ["button", { label: c.orderNow, href: "", variant: "primary" }],
      ],
    },
    {
      id: "bundle",
      settings: { background: "paper" },
      elements: [["product_list", { title: c.bundleProducts, source: "featured", limit: 3, columns: 3 }]],
    },
    benefits(c),
    faq(c),
    closingCta(c),
  ],
};

/** The page a new step of this type starts with. Always has content, so it passes the publish check. */
export function stepPageTree(type: UiStepType, locale: Locale, variant?: StepPageVariant): PageTree {
  // Ids named by place under the same "fs" prefix as every other starting page.
  if (variant === "single-product") return buildPage("fs", singleProductSections("funnel", locale));
  const c = COPY[locale];
  if (variant === "blue") return buildPage("fs", blue(c));
  if (variant) return tree(VARIANTS[variant](c));
  if (type === "landing" || type === "sales") return buildPage("fs", oneProduct(c));
  return tree(PAGES[type](c));
}

/** How many content elements a step's page has — 0 is what the publish check rejects. */
export function pageElementCount(page: PageTree | null | undefined): number {
  let n = 0;
  for (const s of page?.sections ?? []) for (const r of s.rows ?? []) for (const col of r.columns ?? []) n += (col.elements ?? []).length;
  return n;
}
