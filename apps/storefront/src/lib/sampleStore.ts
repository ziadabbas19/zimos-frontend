/**
 * A template shown with the products it was drawn for.
 *
 * The dashboard's template preview is the merchant's own store in the
 * template's look, and its product bands read the merchant's catalogue: a
 * clothes rail hung with kitchen taps, under the merchant's logo, tells no one
 * what the template looks like. The dashboard keeps each imported template's
 * demo products, so it posts them with the page (the preview route's `sample`),
 * and every read of the catalogue that preview makes is answered from them,
 * on the server (lib/serverApiClient) and in the browser (components/preview/SampleShop).
 *
 * Nothing is written to the store, and a shopper's request never has one: a
 * sample lives under its preview's random token, as the posted page does.
 */

export interface SampleProduct {
  name: string;
  slug: string;
  description: string | null;
  /** Files of this storefront's own (/xs/NN/products/…), never an address elsewhere. */
  pictures: string[];
  /** Minor units, as the API sends them. */
  price: number;
  compareAt: number | null;
  /** The groups it is in, by slug. */
  collections: string[];
  options: Array<{ name: string; values: string[] }>;
  variants: Array<{ optionValues: Record<string, string>; price: number; compareAt: number | null }>;
}

export interface SampleStore {
  /** What the header writes where the merchant's name and logo would be. */
  name: string;
  /** This storefront's own address, as a product's picture carries it (lib/product keeps whole addresses only). */
  origin: string;
  currency: string;
  collections: Array<{ name: string; slug: string }>;
  products: SampleProduct[];
}

const MAX_PRODUCTS = 100;
const MAX_VARIANTS = 100;
const SLUG_RE = /^[\p{L}\p{N}][\p{L}\p{N}_-]{0,120}$/u;
const PICTURE_RE = /^\/xs\/[A-Za-z0-9/_.-]{1,200}$/;

const record = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
const list = (value: unknown, most: number): unknown[] => (Array.isArray(value) ? value.slice(0, most) : []);
const words = (value: unknown, most = 200): string => (typeof value === "string" ? value.trim().slice(0, most) : "");
const amount = (value: unknown): number | null => (typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : null);
const slugOf = (value: unknown): string | null => (typeof value === "string" && SLUG_RE.test(value) ? value : null);

function originOf(value: unknown): string | null {
  try {
    const url = new URL(typeof value === "string" ? value : "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

function readProduct(value: unknown): SampleProduct | null {
  const raw = record(value);
  const name = words(raw?.name);
  const slug = slugOf(raw?.slug);
  const price = amount(raw?.price);
  if (!raw || !name || !slug || price === null) return null;
  const options = list(raw.options, 3).flatMap((entry) => {
    const option = record(entry);
    const label = words(option?.name, 60);
    const values = list(option?.values, 30).map((v) => words(v, 60)).filter(Boolean);
    return label && values.length > 0 ? [{ name: label, values }] : [];
  });
  const variants = list(raw.variants, MAX_VARIANTS).flatMap((entry) => {
    const variant = record(entry);
    const cost = amount(variant?.price);
    const chosen = record(variant?.optionValues);
    if (cost === null || !chosen) return [];
    const optionValues = Object.fromEntries(options.map((option) => [option.name, words(chosen[option.name], 60)]));
    return [{ optionValues, price: cost, compareAt: amount(variant?.compareAt) }];
  });
  return {
    name,
    slug,
    description: words(raw.description, 2000) || null,
    pictures: list(raw.pictures, 10).filter((path): path is string => typeof path === "string" && PICTURE_RE.test(path) && !path.includes("..")),
    price,
    compareAt: amount(raw.compareAt),
    collections: list(raw.collections, 20).map(slugOf).filter((s): s is string => s !== null),
    options: variants.length > 0 ? options : [],
    variants,
  };
}

/** The posted sample, each value checked; null when it has no products to show. */
export function readSampleStore(value: unknown): SampleStore | null {
  const raw = record(value);
  if (!raw) return null;
  const products = list(raw.products, MAX_PRODUCTS).map(readProduct).filter((p): p is SampleProduct => p !== null);
  const name = words(raw.name, 80);
  const origin = originOf(raw.origin);
  if (products.length === 0 || !name || !origin) return null;
  const collections = list(raw.collections, 30).flatMap((entry) => {
    const group = record(entry);
    const slug = slugOf(group?.slug);
    const label = words(group?.name, 80);
    return slug && label ? [{ name: label, slug }] : [];
  });
  const currency = typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : "EGP";
  return { name, origin, currency, collections, products };
}

// Ids shaped as the API's are, so nothing that checks one turns it away: a kind and a place in the list.
const idOf = (kind: 1 | 2 | 3, n: number) => `0000000${kind}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const collectionId = (n: number) => idOf(1, n);
const productId = (n: number) => idOf(2, n);
const variantId = (product: number, n: number) => idOf(3, product * 1000 + n);

const MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };

function productAnswer(sample: SampleStore, at: number) {
  const product = sample.products[at];
  const variants = product.variants.length > 0 ? product.variants : [{ optionValues: {}, price: product.price, compareAt: product.compareAt }];
  return {
    id: productId(at),
    name: product.name,
    slug: product.slug,
    description: product.description,
    productType: "physical",
    media: product.pictures.map((path) => ({ url: `${sample.origin}${path}`, path, size: 0, mimeType: MIME[path.split(".").pop()?.toLowerCase() ?? ""] ?? "image/jpeg" })),
    tags: [],
    seo: {},
    variants: variants.map((variant, n) => ({
      id: variantId(at, n),
      sku: null,
      optionValues: variant.optionValues,
      priceAmount: String(variant.price),
      compareAtAmount: variant.compareAt !== null && variant.compareAt > variant.price ? String(variant.compareAt) : null,
      currency: sample.currency,
      weightGrams: null,
      imageUrl: null,
      inStock: true,
    })),
    options: product.options,
    offers: [],
    customFields: [],
    hasOptionGroups: false,
  };
}

const collectionAnswer = (sample: SampleStore, at: number) => ({
  id: collectionId(at),
  name: sample.collections[at].name,
  slug: sample.collections[at].slug,
  description: null,
  seo: {},
  parentId: null,
  position: at,
  imageUrl: null,
  showInHeader: false,
});

function listing(sample: SampleStore, query: URLSearchParams) {
  const wanted = query.get("collectionId") ?? query.get("collection");
  const group = wanted ? sample.collections.findIndex((c, at) => c.slug === wanted || collectionId(at) === wanted) : -1;
  const search = query.get("search")?.trim().toLowerCase() ?? "";
  // Asked for by the slug the template's own pages use; one the sample does not have is empty, as the API's answer is.
  let found = sample.products
    .map((_, at) => at)
    .filter((at) => !wanted || (group >= 0 && sample.products[at].collections.includes(sample.collections[group].slug)))
    .filter((at) => !search || sample.products[at].name.toLowerCase().includes(search));
  const sort = query.get("sort");
  if (sort === "price_asc") found = [...found].sort((a, b) => sample.products[a].price - sample.products[b].price);
  if (sort === "price_desc") found = [...found].sort((a, b) => sample.products[b].price - sample.products[a].price);

  const asked = Number(query.get("limit"));
  const size = Number.isInteger(asked) && asked > 0 ? Math.min(asked, MAX_PRODUCTS) : 24;
  // The simple list (listStorefrontProducts) has no pages: it is the first of these.
  const page = Math.max(1, Math.trunc(Number(query.get("page")) || 1));
  const shown = found.slice((page - 1) * size, page * size).map((at) => productAnswer(sample, at));
  return {
    products: shown,
    nextCursor: null,
    page,
    pageSize: size,
    total: found.length,
    hasMore: page * size < found.length,
    sort: sort ?? "newest",
    ...(group >= 0 ? { collection: collectionAnswer(sample, group), breadcrumbs: [] } : {}),
  };
}

const answer = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/**
 * A fetch for the store's API client: this store's catalogue is answered from
 * the sample, its name and logo are the sample's, and everything else goes
 * `through` as it was.
 */
export function sampleFetch(sample: SampleStore, through: typeof fetch): typeof fetch {
  return async (input, init) => {
    const address = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (init?.method ?? "GET").toUpperCase();
    const url = new URL(address, "http://store.invalid");
    const path = /\/store\/[0-9a-f-]{36}(\/[^?]*)?$/i.exec(url.pathname);
    if (method !== "GET" || !path) return through(input, init);
    const rest = path[1] ?? "";

    if (rest === "") {
      const res = await through(input, init);
      const body = record(await res.clone().json().catch(() => null));
      const store = record(body?.store);
      if (!res.ok || !store) return res;
      return answer({ ...body, store: { ...store, name: sample.name, logoUrl: null, tagline: null, currency: sample.currency } }, res.status);
    }
    if (rest === "/collections") return answer({ collections: sample.collections.map((_, at) => collectionAnswer(sample, at)) });
    if (rest === "/products") return answer(listing(sample, url.searchParams));
    if (rest === "/products/suggest") return answer({ query: url.searchParams.get("q") ?? "", collections: [], products: [] });
    const one = /^\/products\/([^/]+)$/.exec(rest);
    if (one) {
      const ref = decodeURIComponent(one[1]);
      const at = sample.products.findIndex((product, n) => product.slug === ref || productId(n) === ref);
      if (at < 0) return answer({ error: { code: "NOT_FOUND", message: "Product not found" } }, 404);
      return answer({ product: { ...productAnswer(sample, at), rating: null, reviews: [] } });
    }
    return through(input, init);
  };
}
