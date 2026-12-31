import type { BusinessType } from "@store-builder/api-client";
import { xsCatalogOf, type XsCatalog } from "./xsCatalog";

/**
 * The sample products a new store opens with, by what it sells: a page of its
 * own trade, not the whole catalogue of whichever template has the nearest
 * look (a sports shop would open on evening dresses). They are picked from the
 * templates' catalogues by their picture, thumbnails left out. A trade no
 * template sells takes the closest one's, with the few things of its own that
 * the templates have a photo of (`own`).
 *
 * Each has one price and no choices, and never a price it came down from: a
 * store that has sold nothing has no discount to claim.
 */

type Product = XsCatalog["products"][number];

/** `xs/<look>/products/<picture>` of each product to take, look by look. */
function pick(from: Record<string, string[]>): XsCatalog {
  const collections = new Map<string, XsCatalog["collections"][number]>();
  const products = Object.entries(from).flatMap(([look, pictures]) => {
    const catalog = xsCatalogOf(look);
    const groups = new Map((catalog?.collections ?? []).map((group) => [group.slug, group]));
    return pictures.flatMap((picture) => {
      const found = catalog?.products.find((product) => product.image.endsWith(`/products/${picture}`));
      if (!found) return [];
      const { compareAt: _was, options: _choices, variants: _each, ...plain } = found;
      // Best sellers and offers are claims, not kinds of product.
      const kinds = found.collections.filter((slug) => groups.has(slug) && !CLAIMS.test(slug));
      for (const slug of kinds) collections.set(slug, groups.get(slug)!);
      return [{ ...plain, collections: kinds }];
    });
  });
  return { look: "start", collections: [...collections.values()], products };
}

const CLAIMS = /best|deal|sale|trend|latest|new-|bundle/;

/** Things the templates show in a photo but have in no catalogue. */
const own = (products: Array<Omit<Product, "collections">>): XsCatalog => ({ look: "start", collections: [], products: products.map((product) => ({ ...product, collections: [] })) });

const BEAUTY = own([
  { image: "/xs/05/products/p02b.jpg", price: 950, name: "Eau de Parfum Set", nameAr: "طقم عطور", description: "Three small scents in one box.", descriptionAr: "ثلاثة عطور صغيرة في علبة واحدة." },
  { image: "/xs/04/insta-5.jpg", price: 140, name: "Hand Cream", nameAr: "كريم لليدين", description: "A light hand cream for every day.", descriptionAr: "كريم خفيف لليدين للاستخدام اليومي." },
]);

const KIDS = own([{ image: "/xs/04/insta-4.jpg", price: 280, name: "Knitted Baby Romper", nameAr: "أفرول تريكو للرضّع", description: "A soft knitted romper with buttons.", descriptionAr: "أفرول تريكو ناعم بأزرار." }]);

const SERVICES = own(
  [
    { image: "/xs/22/story-2.png", price: 500, name: "Consultation", nameAr: "استشارة", description: "A one-hour talk about what the client needs.", descriptionAr: "جلسة لمدة ساعة نفهم فيها ما يحتاج إليه العميل." },
    { image: "/xs/22/story-1.png", price: 600, name: "Maintenance and Repair", nameAr: "صيانة وإصلاح", description: "A check of what is broken, then the repair.", descriptionAr: "نفحص العطل ثم نصلحه." },
    { image: "/xs/23/story.jpg", price: 350, name: "Made to Measure", nameAr: "تفصيل على المقاس", description: "Measured, cut and sewn for the client.", descriptionAr: "نأخذ المقاس ثم نقصّ ونخيط للعميل." },
    { image: "/xs/22/story-3.png", price: 400, name: "Workshop Visit", nameAr: "زيارة الورشة", description: "An appointment at the workshop at the time the client picks.", descriptionAr: "موعد في الورشة في الوقت الذي يختاره العميل." },
  ].map((service) => ({ ...service, productType: "service" as const }))
);

/** One list out of several stores', without their categories: a beauty shop has no use for "Kids". */
const joined = (...lists: XsCatalog[]): XsCatalog => own(lists.flatMap((list) => list.products));

/** Different things that go with any shop: what "other" opens with. */
const MIX = joined(...Object.entries({ "01": "p06.jpg", "15": "p02.png", "02": "p03.png", "08": "p03.jpg", "03": "p07.jpg", "09": "p01.png", "05": "p08.png", "07": "p11.jpg" }).map(([look, picture]) => pick({ [look]: [picture] })));

const BY_TRADE: Record<BusinessType, XsCatalog> = {
  fashion: pick({ "01": ["p01.jpg", "p07.jpg", "p09.jpg", "p05.jpg", "p11.jpg", "p04.jpg", "p17.jpg", "p13.jpg", "p02.jpg", "p12.jpg"] }),
  electronics: pick({ "15": ["p02.png", "p07.png", "p01.png", "p09.png", "p04.png", "p06.png", "p05.png", "p08.png"] }),
  beauty: joined(BEAUTY, pick({ "04": ["p20.jpg", "p07.jpg", "p17.jpg", "p01.jpg", "p06.jpg", "p03.jpg"] })),
  food: pick({ "07": ["p11b.jpg", "p04.jpg", "p06.jpg", "p12.jpg", "p01.jpg", "p08.jpg", "p05.jpg", "p02.jpg", "p03.jpg", "p09.jpg", "p07.jpg", "p10.jpg"] }),
  home: pick({ "02": ["p01.png", "p02.png", "p03.png"], "09": ["p01.png", "p06.png", "p05.png", "p04.png", "p02.png"] }),
  accessories: joined(pick({ "05": ["p08.png"], "01": ["p06.jpg"], "03": ["p07.jpg"], "04": ["p20.jpg"] }), pick({ "05": ["p06.jpg", "p05.jpg"], "01": ["p12.jpg", "p15.jpg"] })),
  kids: joined(pick({ "06": ["p02.jpg", "p05.jpg", "p08.jpg"] }), KIDS),
  sports: pick({ "08": ["p03.jpg", "p01f.jpg", "p01b.jpg", "p01.jpg", "p01c.jpg", "p01e.jpg", "p01g.jpg", "p01h.jpg"] }),
  services: SERVICES,
  other: MIX,
};

export function starterProducts(trade: BusinessType | null | undefined): XsCatalog {
  return (trade && BY_TRADE[trade]) || MIX;
}
