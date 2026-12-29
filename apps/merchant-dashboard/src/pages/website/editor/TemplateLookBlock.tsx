import { Button } from "@store-builder/ui";
import { contrastRatio, MIN_TEXT_CONTRAST } from "@/lib/contrast";
import { useWornLook } from "./wornLook";
import { useEditorLocale } from "./editorLocale";
import { ColorWell } from "./theme/ColorWell";
import { LookBlock, lookTextButtonClass } from "./theme/parts";

/**
 * One "Template look" for a store that wears an imported template: the
 * heading face, the text face (each a Latin face with its Arabic partner),
 * the buttons' corners, the size of the words, the space between sections,
 * the page's colour and the small colours that otherwise follow the brand's —
 * every band, the header and the footer at once, live in the
 * preview (storefront lib/xsTokens.ts, the same keys and ranges). Saved as
 * `themeSettings.xsTokens`; only what the merchant changes is kept, and a
 * band's own look still wins. The colour is the store's brand colour above.
 */

/** The storefront's FACES, by key: the label shown here. */
export const TEMPLATE_FACES: ReadonlyArray<{ key: string; label: string }> = [
  { key: "poppins", label: "Poppins · تجول" },
  { key: "playfair", label: "Playfair Display · المسيري" },
  { key: "inter", label: "Inter · IBM Plex Arabic" },
  { key: "jost", label: "Jost · تجول" },
  { key: "marcellus", label: "Marcellus · أميري" },
  { key: "montserrat", label: "Montserrat · القاهرة" },
  { key: "nunito", label: "Nunito Sans · المراعي" },
  { key: "opensans", label: "Open Sans · القاهرة" },
  { key: "raleway", label: "Raleway · ريدكس" },
  { key: "roboto", label: "Roboto · IBM Plex Arabic" },
  { key: "rubik", label: "Rubik · ريدكس" },
  { key: "lato", label: "Lato · المراعي" },
  { key: "syne", label: "Syne · ريم كوفي" },
  { key: "cookie", label: "Cookie · رقعة" },
  { key: "lalezar", label: "Nunito Sans · لاله‌زار" },
];

/** How many of each template's text colours are under 4.5:1 on their own ground (storefront lib/xsReadable.ts). */
export const TOO_LIGHT: Record<string, number> = {"01":1,"10":1,"13":3,"14":1,"15":1,"18":1,"21":1,"03":3,"05":1,"07":2,"08":3};

export interface TemplateTokens {
  readable?: boolean;
  display?: string;
  sans?: string;
  radius?: number;
  scale?: number;
  space?: number;
  ground?: string;
  cardLine?: string;
  badge?: string;
  /** The price on a product card. */
  price?: string;
  /** The discount badge's corners, px. */
  badgeRadius?: number;
  /** A card's picture fills its frame, where the template leaves a margin round it. */
  cardFit?: "cover";
  button?: string;
  /** The card on the store's own pages: the template's, or framed with a wide button (storefront lib/xsCard.ts). */
  card?: "button";
  /** The words on that card's button there, in place of "Quick View". */
  cardView?: string;
  cardButton?: boolean;
  cardSaving?: boolean;
  cardColours?: boolean;
  cardStars?: boolean;
  /** The card's words and price in the middle. */
  cardAlign?: "center";
  /** The discount badge under the picture, not on it. */
  badgePlace?: "under";
}

/** The longest the card's button may say (storefront lib/xsCard.ts). */
const MAX_VIEW = 40;

/** What a product card can also show (storefront lib/xsCard.ts). */
const CARD_PARTS = ["cardButton", "cardSaving", "cardColours", "cardStars"] as const;

const COLOURS = ["ground", "cardLine", "badge", "price", "button"] as const;
type TokenColour = (typeof COLOURS)[number];

/** The templates whose page is dark and whose words are light (storefront NATIVE_DARK_LOOKS); the rest write in near-black. */
const DARK_TEMPLATES = ["19", "22"];

type Blob = Record<string, unknown>;

/** The saved tokens as the panel edits them. */
export function readTemplateTokens(saved: unknown): TemplateTokens {
  const o = saved && typeof saved === "object" && !Array.isArray(saved) ? (saved as Blob) : {};
  const face = (v: unknown) => (typeof v === "string" && TEMPLATE_FACES.some((f) => f.key === v) ? v : undefined);
  const num = (v: unknown, least: number, most: number) => (typeof v === "number" && v >= least && v <= most ? v : undefined);
  const out: TemplateTokens = {};
  if (face(o.display)) out.display = o.display as string;
  if (face(o.sans)) out.sans = o.sans as string;
  if (num(o.radius, 0, 40) !== undefined) out.radius = o.radius as number;
  if (num(o.scale, 85, 125) !== undefined && o.scale !== 100) out.scale = o.scale as number;
  if (num(o.space, 50, 150) !== undefined && o.space !== 100) out.space = o.space as number;
  if (num(o.badgeRadius, 0, 40) !== undefined) out.badgeRadius = o.badgeRadius as number;
  if (o.cardFit === "cover") out.cardFit = "cover";
  if (o.readable === true) out.readable = true;
  for (const key of COLOURS) if (typeof o[key] === "string" && /^#[0-9a-f]{6}$/i.test(o[key])) out[key] = o[key];
  if (o.card === "button") out.card = "button";
  if (typeof o.cardView === "string" && o.cardView.trim()) out.cardView = o.cardView.slice(0, MAX_VIEW);
  for (const key of CARD_PARTS) if (o[key] === true) out[key] = true;
  if (o.cardAlign === "center") out.cardAlign = "center";
  if (o.badgePlace === "under") out.badgePlace = "under";
  return out;
}

/** The blob to save: undefined once everything is the template's again. */
export function writeTemplateTokens(tokens: TemplateTokens): Blob | undefined {
  const out = readTemplateTokens(tokens);
  return Object.keys(out).length > 0 ? (out as Blob) : undefined;
}

const WORDS = {
  en: {
    title: "Template look",
    hint: "Changes every section, the header and the footer at once. Anything a section sets for itself still wins. The colour is the one under Brand colour.",
    heading: "Heading font",
    body: "Text font",
    template: "The template's own",
    corners: "Button corners",
    cornersHint: "0 is square; 20 or more is a pill.",
    words: "Size of the words",
    spacing: "Space between sections",
    reset: "Back to the template's look",
    colours: {
      ground: "Page background",
      cardLine: "Line around product cards",
      badge: "Discount badge",
      price: "Price on the card",
      button: "Buttons inside sections",
    },
    groundHint: "Behind every section and on the shop's own pages: products, cart, questions, about. A section set to Raised shows a lighter shade of it.",
    groundWarning: "This template's words are hard to read on this colour. Choose a shade closer to the template's own.",
    followsBrand: "Follows the brand colour",
    badgeCorners: "Corners of the discount badge",
    cardFit: "Pictures fill the product card",
    cardFitHint: "Without the margin some templates leave round a picture. A picture of another shape loses its edges.",
    cardShape: "Product card on the shop's own pages",
    cardShapes: { template: "The template's own", button: "Framed, with a wide button" },
    cardShapeHint: "All products, search and similar products. Framed is the card of a “Savings offers” section, in your colours.",
    cardView: "Words on the card's button",
    cardViewPlaceholder: "Quick View",
    cardViewHint: "On those same pages. {option} is the product's first option: “Choose {option}” reads “Choose Colour”. Leave it empty for “Quick View”.",
    card: "On the product card",
    cardParts: {
      cardButton: "“Add to cart” button",
      cardSaving: "“You save …” on a reduced product",
      cardColours: "Dots for the colours it comes in",
      cardStars: "Stars, once it has reviews from delivered orders",
    },
    cardAlign: "Name and price in the middle",
    badgePlace: "Discount badge under the picture",
    clear: "Use the template's",
    readable: "Easier-to-read text",
    readableHint: (n: number) => `${n} of this template's text colours are lighter than the 4.5:1 contrast easy reading needs. This darkens them just enough, keeping their hue.`,
  },
  ar: {
    title: "شكل القالب",
    hint: "يغيّر كل الأقسام ورأس الصفحة وتذييلها مرة واحدة. ما يحدده القسم لنفسه يبقى كما هو. اللون هو المحدد في «لون العلامة».",
    heading: "خط العناوين",
    body: "خط الكلام",
    template: "خط القالب الأصلي",
    corners: "استدارة الأزرار",
    cornersHint: "0 مربعة؛ 20 أو أكتر كبسولة.",
    words: "حجم الكلام",
    spacing: "المسافة بين الأقسام",
    reset: "رجوع لشكل القالب",
    colours: {
      ground: "خلفية الصفحة",
      cardLine: "الإطار حول بطاقات المنتجات",
      badge: "شارة الخصم",
      price: "السعر على البطاقة",
      button: "الأزرار داخل الأقسام",
    },
    groundHint: "تظهر خلف كل الأقسام وفي صفحات المتجر نفسها: المنتجات والسلة والأسئلة ومن نحن. القسم الذي خلفيته «لون بارز» يظهر بدرجة أفتح منها.",
    groundWarning: "كلام هذا القالب صعب القراءة على هذا اللون. اختر درجة أقرب إلى لون القالب.",
    followsBrand: "يتبع لون العلامة",
    badgeCorners: "استدارة شارة الخصم",
    cardFit: "الصور تملأ بطاقة المنتج",
    cardFitHint: "بدون الهامش الذي تتركه بعض القوالب حول الصورة. الصورة بمقاس مختلف تُقص أطرافها.",
    cardShape: "بطاقة المنتج في صفحات المتجر",
    cardShapes: { template: "بطاقة القالب الأصلية", button: "بإطار وزر عريض" },
    cardShapeHint: "في «كل المنتجات» والبحث والمنتجات المشابهة. البطاقة ذات الإطار هي بطاقة قسم «عروض التوفير»، بألوان متجرك.",
    cardView: "الكلام على زر البطاقة",
    cardViewPlaceholder: "نظرة سريعة",
    cardViewHint: "في الصفحات نفسها. {option} هو أول خيار في المنتج: «اختر {option}» تظهر «اختر اللون». اتركه فارغًا ليظهر «نظرة سريعة».",
    card: "على بطاقة المنتج",
    cardParts: {
      cardButton: "زر «أضف إلى السلة»",
      cardSaving: "سطر «وفّرت …» على المنتج المخفّض",
      cardColours: "دوائر بالألوان المتاحة",
      cardStars: "النجوم، عندما تصله تقييمات من طلبات تم توصيلها",
    },
    cardAlign: "الاسم والسعر في المنتصف",
    badgePlace: "شارة الخصم تحت الصورة",
    clear: "ارجع إلى لون القالب",
    readable: "كلام أسهل في القراية",
    readableHint: (n: number) => `${n} من ألوان النصوص في هذا القالب أفتح من نسبة التباين 4.5:1 اللازمة لقراءة مريحة. يغمّقها هذا بالقدر الكافي فقط مع الحفاظ على درجتها.`,
  },
};

const selectClass =
  "h-10 w-full rounded-[0.75rem] bg-paper-sunken px-2 text-sm ring-1 ring-line focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:h-11";

export function TemplateLookBlock({ saved, onChange }: { saved: unknown; onChange: (next: Blob | undefined, historyKey?: string) => void }) {
  const w = WORDS[useEditorLocale() === "ar" ? "ar" : "en"];
  const look = useWornLook();
  if (look === null) return null;
  const tokens = readTemplateTokens(saved);
  const set = (patch: Partial<TemplateTokens>, key?: string) => onChange(writeTemplateTokens({ ...tokens, ...patch }), key);

  const face = (name: "display" | "sans", label: string) => (
    <label className="block space-y-1">
      <span className="text-sm font-medium text-ink-soft">{label}</span>
      <select className={selectClass} value={tokens[name] ?? ""} onChange={(e) => set({ [name]: e.target.value || undefined })}>
        <option value="">{w.template}</option>
        {TEMPLATE_FACES.map((f) => (
          <option key={f.key} value={f.key}>
            {f.label}
          </option>
        ))}
      </select>
    </label>
  );

  const slider = (name: "scale" | "space", label: string, least: number, most: number) => {
    const value = tokens[name] ?? 100;
    return (
      <label className="block space-y-1">
        <span className="flex items-center justify-between text-sm font-medium text-ink-soft">
          {label}
          <output className="tabular-nums text-ink">{value}%</output>
        </span>
        <input
          type="range"
          min={least}
          max={most}
          step={5}
          value={value}
          className="w-full accent-[var(--color-primary)]"
          onChange={(e) => set({ [name]: Number(e.target.value) }, `template-look:${name}`)}
        />
      </label>
    );
  };

  const corners = (name: "radius" | "badgeRadius", label: string, hint?: string) => (
    <label className="block space-y-1">
      <span className="flex items-center justify-between text-sm font-medium text-ink-soft">
        {label}
        <output className="tabular-nums text-ink">{tokens[name] === undefined ? "—" : `${tokens[name]}px`}</output>
      </span>
      <input
        type="range"
        min={0}
        max={40}
        step={1}
        value={tokens[name] ?? 0}
        aria-describedby={hint ? `template-look-${name}` : undefined}
        className="w-full accent-[var(--color-primary)]"
        onChange={(e) => set({ [name]: Number(e.target.value) }, `template-look:${name}`)}
      />
      {hint && (
        <span id={`template-look-${name}`} className="block text-sm text-ink-soft">
          {hint}
        </span>
      )}
    </label>
  );

  const colour = (name: TokenColour) => (
    <ColorWell
      key={name}
      label={w.colours[name]}
      hint={name === "ground" ? w.groundHint : undefined}
      value={tokens[name] ?? null}
      fallback="#FFFFFF"
      unset={name === "ground" || name === "price" ? w.template : w.followsBrand}
      onChange={(hex) => set({ [name]: hex }, `template-look:${name}`)}
    >
      {name === "ground" && tokens.ground && contrastRatio(tokens.ground, DARK_TEMPLATES.includes(look) ? "#FFFFFF" : "#2B2B2B") < MIN_TEXT_CONTRAST ? <p className="text-sm text-danger">{w.groundWarning}</p> : null}
      {tokens[name] ? (
        <button type="button" className={lookTextButtonClass} onClick={() => set({ [name]: undefined })}>
          {w.clear}
        </button>
      ) : null}
    </ColorWell>
  );

  return (
    <LookBlock title={w.title} hint={w.hint}>
      {COLOURS.map(colour)}
      <label className="block space-y-1">
        <span className="text-sm font-medium text-ink-soft">{w.cardShape}</span>
        <select className={selectClass} value={tokens.card ?? ""} aria-describedby="template-look-card" onChange={(e) => set({ card: e.target.value === "button" ? "button" : undefined })}>
          <option value="">{w.cardShapes.template}</option>
          <option value="button">{w.cardShapes.button}</option>
        </select>
        <span id="template-look-card" className="block text-sm text-ink-soft">
          {w.cardShapeHint}
        </span>
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium text-ink-soft">{w.cardView}</span>
        <input
          type="text"
          dir="auto"
          className={selectClass}
          value={tokens.cardView ?? ""}
          maxLength={MAX_VIEW}
          placeholder={w.cardViewPlaceholder}
          aria-describedby="template-look-view"
          onChange={(e) => set({ cardView: e.target.value }, "template-look:cardView")}
        />
        <span id="template-look-view" className="block text-sm text-ink-soft">
          {w.cardViewHint}
        </span>
      </label>
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium text-ink-soft">{w.card}</legend>
        {CARD_PARTS.map((name) => (
          <label key={name} className="flex items-start gap-2 text-sm text-ink">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[var(--color-primary)]"
              checked={tokens[name] === true}
              onChange={(e) => set({ [name]: e.target.checked || undefined })}
            />
            {w.cardParts[name]}
          </label>
        ))}
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-primary)]"
            checked={tokens.cardAlign === "center"}
            onChange={(e) => set({ cardAlign: e.target.checked ? "center" : undefined })}
          />
          {w.cardAlign}
        </label>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-primary)]"
            checked={tokens.badgePlace === "under"}
            onChange={(e) => set({ badgePlace: e.target.checked ? "under" : undefined })}
          />
          {w.badgePlace}
        </label>
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-primary)]"
            checked={tokens.cardFit === "cover"}
            onChange={(e) => set({ cardFit: e.target.checked ? "cover" : undefined })}
          />
          <span>
            {w.cardFit}
            <span className="block text-ink-soft">{w.cardFitHint}</span>
          </span>
        </label>
      </fieldset>
      {face("display", w.heading)}
      {face("sans", w.body)}
      {corners("radius", w.corners, w.cornersHint)}
      {corners("badgeRadius", w.badgeCorners)}
      {(TOO_LIGHT[look] ?? 0) > 0 && (
        <label className="flex items-start gap-2 text-sm text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-4 accent-[var(--color-primary)]"
            checked={tokens.readable === true}
            onChange={(e) => set({ readable: e.target.checked || undefined })}
          />
          <span>
            <span className="block font-medium">{w.readable}</span>
            <span className="block text-sm text-ink-soft">{w.readableHint(TOO_LIGHT[look])}</span>
          </span>
        </label>
      )}
      {slider("scale", w.words, 85, 125)}
      {slider("space", w.spacing, 50, 150)}
      {saved !== undefined && saved !== null && (
        <Button type="button" size="sm" variant="outline" onClick={() => onChange(undefined)}>
          {w.reset}
        </Button>
      )}
    </LookBlock>
  );
}
