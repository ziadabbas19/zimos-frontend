import { useState } from "react";
import { Button, Input } from "@store-builder/ui";
import { useWorkspace } from "@/context/WorkspaceContext";
import { HelpMark } from "@/components/HelpMark";
import { Section } from "@/components/Section";
import { Segmented } from "@/components/Segmented";
import { Select } from "@/components/Select";
import { useToast } from "@/components/Toast";
import { IconGlobe, IconPhoneDevice } from "@/components/icons";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useErrorMessage } from "@/lib/errorMessages";
import { STORE_ALWAYS_LIGHT_ENABLED } from "@/lib/features";
import { useSaveThemeSettings } from "@/lib/themeSettingsSave";

const STRINGS = {
  en: {
    title: "Shoppers' language",
    description: "The language your store opens in, and whether shoppers can switch it.",
    opensIn: "Store opens in",
    opensInHint: "A shopper's own choice wins. Anything you haven't translated shows as you wrote it.",
    ar: "Arabic",
    en: "English",
    button: "Show the language button",
    buttonHint: "In your store's header and phone menu.",
    ownHeader: "Your store's current header has its own switch: website editor → Header.",
    looksIn: "Store looks",
    looksInHint: "A shopper's own choice wins while the button shows.",
    light: "Light",
    dark: "Dark",
    modeButton: "Show the light/dark button",
    modeButtonHint: "Beside the language button.",
    digits: "1, 2, 3 in Arabic",
    digitsHint: "Prices and numbers in the Arabic store, instead of ١، ٢، ٣.",
    whole: "Hide .00 on whole prices",
    wholeHint: "A price with piastres keeps them.",
    toolbar: "Bottom bar on phones",
    toolbarHint: "Home, shop, cart and search, always in reach.",
    floating: "Floating bar",
    floatingHint: "A rounded card with home, sections, your offers, search and WhatsApp. It steps aside while scrolling down.",
    offerLabel: "Offers button: its name",
    offerHref: "Offers button: its link",
    offerEmpty: "Offers",
    offerHrefExample: "e.g. /products?collection=offers",
    offerBoth: "The button needs a name and a link. Empty both to remove it.",
    saveOffer: "Save the button",
    buyBar: "Buy bar with the product on it",
    buyBarHint: "On the product page: its picture, name and price beside “Add to cart”, on computers too.",
    cartSuggestions: "“You may also like” in the side cart",
    cartSuggestionsHint: "A row under the cart's lines: what your cross-sell rules say, or what is often bought together.",
    deliveryDays: "Delivery days on the product page",
    deliveryDaysHint: "The days written on your shipping rates, under the price. A store with none written shows nothing.",
    video: "Product video",
    videoHint: "First in the pictures: the product's first picture with a play button on it, and the video plays in its place. After the price: on phones the buy buttons come before the video, and a computer keeps it under the pictures.",
    videoUnder: "Under the pictures",
    videoFirst: "First in the pictures",
    videoAfterBuy: "After the price on phones",
    about: "Product description",
    aboutHint: "Where it stands on the product page, beside the order form or the buy buttons.",
    aboutProduct: "As each product says",
    aboutBefore: "Before the order form",
    aboutAfter: "After the order form",
    badge: "Discount badge",
    badgeHint: "The same words on product cards and on the product page.",
    badgeOwn: "As each page has it",
    badgePercent: "The percent saved",
    badgeAmount: "The amount saved",
    badgeMin: "Show the badge from",
    badgeMinHint: "A smaller discount has no badge. Its old price still shows.",
    badgeAny: "Any discount",
    badgeFrom: "{n}% and up",
    quietReviews: "Hide empty reviews and questions",
    quietReviewsHint: "Until the first one arrives, reviews are hidden and questions take one line. The review links you send still open the form.",
    ownMode: "Your store's current header has its own light/dark switch.",
    darkAlready: "Your store's template is dark already, so it has no light look to switch to.",
    lookTitle: "The store on a phone",
    lookDescription: "The bars that keep buying and moving around in reach.",
    saved: "Saved.",
  },
  ar: {
    title: "لغة المتجر للمشترين",
    description: "اللغة التي يفتح بها متجرك، وهل يستطيع المشتري تغييرها.",
    opensIn: "يفتح المتجر بـ",
    opensInHint: "اختيار المشتري نفسه يتقدّم على هذا. وما لم تترجمه يظهر كما كتبته.",
    ar: "العربية",
    en: "الإنجليزية",
    button: "إظهار زر اللغة",
    buttonHint: "في رأس متجرك وقائمة الجوال.",
    ownHeader: "رأس متجرك الحالي له زر خاص به: محرر الموقع ← الرأس.",
    looksIn: "مظهر المتجر",
    looksInHint: "اختيار المشتري نفسه يتقدّم على هذا ما دام الزر ظاهرًا.",
    light: "فاتح",
    dark: "داكن",
    modeButton: "إظهار زر الفاتح/الداكن",
    modeButtonHint: "بجانب زر اللغة.",
    digits: "أرقام 1، 2، 3 بالعربية",
    digitsHint: "الأسعار والأعداد في المتجر العربي بدل ١، ٢، ٣.",
    whole: "إخفاء 00. من الأسعار الصحيحة",
    wholeHint: "السعر الذي به قروش يحتفظ بها.",
    toolbar: "شريط سفلي على الجوال",
    toolbarHint: "الرئيسية والتسوق والسلة والبحث في متناول اليد دائمًا.",
    floating: "شريط عائم",
    floatingHint: "بطاقة بحواف دائرية فيها الرئيسية والأقسام وعروضك والبحث وواتساب. تختفي أثناء النزول في الصفحة.",
    offerLabel: "زر العروض: اسمه",
    offerHref: "زر العروض: رابطه",
    offerEmpty: "العروض",
    offerHrefExample: "مثلًا: /products?collection=offers",
    offerBoth: "الزر يحتاج اسمًا ورابطًا. أفرغ الخانتين لإزالته.",
    saveOffer: "حفظ الزر",
    buyBar: "شريط شراء عليه المنتج",
    buyBarHint: "في صفحة المنتج: صورته واسمه وسعره بجانب «أضف للسلة»، وعلى الكمبيوتر أيضًا.",
    cartSuggestions: "«قد يعجبك أيضًا» في السلة الجانبية",
    cartSuggestionsHint: "صف تحت منتجات السلة: ما تحدده قواعد المنتجات المقترحة، أو ما يُشترى معًا عادةً.",
    deliveryDays: "أيام التوصيل في صفحة المنتج",
    deliveryDaysHint: "الأيام المكتوبة في أسعار الشحن لديك، تحت السعر. إذا لم تكتبها فلن يظهر شيء.",
    video: "فيديو المنتج",
    videoHint: "أول الصور: صورة المنتج الأولى وعليها زر تشغيل، ويعمل الفيديو مكانها. بعد السعر: على الجوال تأتي أزرار الشراء قبل الفيديو، وعلى الكمبيوتر يبقى تحت الصور.",
    videoUnder: "تحت الصور",
    videoFirst: "أول الصور",
    videoAfterBuy: "بعد السعر على الجوال",
    about: "وصف المنتج",
    aboutHint: "مكانه في صفحة المنتج، بجوار نموذج الطلب أو أزرار الشراء.",
    aboutProduct: "حسب إعداد كل منتج",
    aboutBefore: "قبل نموذج الطلب",
    aboutAfter: "بعد نموذج الطلب",
    badge: "شارة الخصم",
    badgeHint: "الكلمات نفسها على بطاقات المنتجات وفي صفحة المنتج.",
    badgeOwn: "حسب كل صفحة",
    badgePercent: "نسبة التوفير",
    badgeAmount: "مبلغ التوفير",
    badgeMin: "تظهر الشارة ابتداءً من",
    badgeMinHint: "الخصم الأقل من ذلك بلا شارة، ويبقى سعره القديم ظاهرًا.",
    badgeAny: "أي خصم",
    badgeFrom: "{n}% فأكثر",
    quietReviews: "إخفاء التقييمات والأسئلة الفارغة",
    quietReviewsHint: "حتى يصل أول تقييم أو سؤال، تختفي التقييمات وتأخذ الأسئلة سطرًا واحدًا. روابط التقييم التي ترسلها تفتح النموذج كما هي.",
    ownMode: "رأس متجرك الحالي له زر فاتح/داكن خاص به.",
    darkAlready: "قالب متجرك داكن أصلًا، فليس له مظهر فاتح يُبدَّل إليه.",
    lookTitle: "المتجر على الهاتف",
    lookDescription: "الأشرطة التي تُبقي الشراء والتنقل في متناول اليد.",
    saved: "تم الحفظ.",
  },
} satisfies Messages;

type Blob = Record<string, unknown>;

/**
 * What a shopper sees first and what they may switch, saved in themeSettings
 * as `shopperDisplay` (read by the storefront's lib/shopperDisplay, and by the
 * API for the language it answers in):
 *
 *   locale            "ar" | "en": the language the store opens in for a shopper who hasn't picked one
 *   localeSwitch      the language button in a template's header and phone menu
 *   colorMode         "light" | "dark": the look an imported template opens in (storefront lib/storeColorMode)
 *   colorModeSwitch   the light/dark button beside the language one
 *   digits            "latin": 1, 2, 3 on the Arabic store
 *   wholePrices       no ".00" on a price without piastres
 *
 * and, beside it, `mobileToolbar`: the bar along the bottom of a phone
 * (storefront components/shell/ThemeChrome). `toolbar` ({ style: "floating",
 * offer }) draws it as a card, `buyBar` ({ style: "card" }) the product page's
 * buy bar with the product on it (storefront lib/phoneBar). `cartSuggestions`
 * puts the cart page's suggestions in the side cart too, and `deliveryDays`
 * the shipping rates' days under a product's price. `videoAfterBuy` moves a
 * product's videos after its price and buy buttons on a phone, and `videoFirst`
 * plays them on the first pictures.
 *
 * A store that never saved it reads as Arabic, light and no buttons: exactly
 * how every store worked before.
 */
interface ShopperDisplay {
  locale: "ar" | "en";
  localeSwitch: boolean;
  colorMode: "light" | "dark";
  colorModeSwitch: boolean;
  /** "auto" is the language's own digits, ١، ٢، ٣ in Arabic. */
  digits: "auto" | "latin";
  wholePrices: boolean;
}

/** Templates that are dark already (storefront lib/xsDarkPalette.mjs NATIVE_DARK_LOOKS): no light look to switch to. */
const DARK_ALREADY = new Set(["19", "22"]);

function readShopperDisplay(themeSettings: unknown): ShopperDisplay {
  const settings = themeSettings && typeof themeSettings === "object" && !Array.isArray(themeSettings) ? (themeSettings as Blob) : {};
  const raw = settings.shopperDisplay;
  const display = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Blob) : {};
  return {
    locale: display.locale === "en" ? "en" : "ar",
    localeSwitch: display.localeSwitch === true,
    colorMode: display.colorMode === "dark" ? "dark" : "light",
    colorModeSwitch: display.colorModeSwitch === true,
    digits: display.digits === "latin" ? "latin" : "auto",
    wholePrices: display.wholePrices === true,
  };
}

/**
 * The settings with one part of shopperDisplay changed; whatever else is in it
 * is kept. The language's two values are always written; the look's only once
 * the merchant touches one, so a store that never did keeps no look of its own.
 */
function withShopperDisplay(themeSettings: Blob, change: Partial<ShopperDisplay>): Blob {
  const raw = themeSettings.shopperDisplay;
  const kept = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Blob) : {};
  const was = readShopperDisplay(themeSettings);
  return { ...themeSettings, shopperDisplay: { ...kept, locale: was.locale, localeSwitch: was.localeSwitch, ...change } };
}

const objectOf = (value: unknown): Blob => (value && typeof value === "object" && !Array.isArray(value) ? (value as Blob) : {});

/** The floating bar's raised button: its name and link, saved together. */
function OfferButtonFields({ saved, busy, t, onSave }: { saved: Blob; busy: boolean; t: { offerLabel: string; offerHref: string; offerHrefExample: string; offerBoth: string; offerEmpty: string; saveOffer: string }; onSave: (offer: { label: string; href: string } | null) => void }) {
  const [label, setLabel] = useState(typeof saved.label === "string" ? saved.label : "");
  const [href, setHref] = useState(typeof saved.href === "string" ? saved.href : "");
  // Half a button used to save as no button, without a word.
  const [half, setHalf] = useState(false);
  return (
    <form
      className="grid gap-2 py-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      onSubmit={(e) => {
        e.preventDefault();
        const incomplete = Boolean(label.trim()) !== Boolean(href.trim());
        setHalf(incomplete);
        if (!incomplete) onSave(label.trim() ? { label: label.trim(), href: href.trim() } : null);
      }}
    >
      <label className="block text-xs text-ink-soft">
        {t.offerLabel}
        <Input className="mt-1" dir="auto" maxLength={20} aria-invalid={(half && !label.trim()) || undefined} placeholder={t.offerEmpty} value={label} onChange={(e) => setLabel(e.target.value)} />
      </label>
      <label className="block text-xs text-ink-soft">
        {t.offerHref}
        <Input className="mt-1" dir="ltr" maxLength={300} aria-invalid={(half && !href.trim()) || undefined} placeholder={t.offerHrefExample} value={href} onChange={(e) => setHref(e.target.value)} />
      </label>
      <Button type="submit" variant="outline" disabled={busy}>
        {t.saveOffer}
      </Button>
      {half && (
        <p role="alert" className="text-xs font-medium text-danger sm:col-span-3">
          {t.offerBoth}
        </p>
      )}
    </form>
  );
}

/** What both sections below read, and how a change of either is saved: at once, on the server's copy. */
function useShopperDisplay() {
  const t = useT(STRINGS);
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { currentWorkspace } = useWorkspace();
  const save = useSaveThemeSettings();
  const [busy, setBusy] = useState(false);

  const themeSettings = currentWorkspace?.themeSettings;
  const display = readShopperDisplay(themeSettings);
  // The button sits in an imported template's header; any other header has its own switch in the editor.
  const xsLook = (themeSettings as Blob | undefined)?.xsLook;
  const templateHeader = typeof xsLook === "string" && xsLook.trim() !== "";

  function change(next: Partial<ShopperDisplay>) {
    return write((current) => {
      const was = readShopperDisplay(current);
      if (Object.entries(next).every(([key, value]) => was[key as keyof ShopperDisplay] === value)) return null;
      return withShopperDisplay(current, next);
    });
  }

  async function write(next: (current: Blob) => Blob | null) {
    setBusy(true);
    try {
      // Built on the server's copy, so nothing another screen saved meanwhile is lost (lib/themeSettingsSave).
      await save((current) => {
        const themeSettings = next(current);
        return themeSettings && { themeSettings };
      });
      toast.success(t.saved);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return { t, busy, themeSettings, display, xsLook, templateHeader, change, write };
}

type SwitchRow = [label: string, hint: string, checked: boolean, set: (on: boolean) => Promise<void>];

function SwitchRows({ rows, busy }: { rows: SwitchRow[]; busy: boolean }) {
  return rows.map(([label, hint, checked, set]) => (
    <label key={label} className="flex cursor-pointer items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-ink">{label}</span>
        <span className="mt-0.5 block text-xs text-ink-soft">{hint}</span>
      </span>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-primary" checked={checked} disabled={busy} onChange={(e) => void set(e.target.checked)} />
    </label>
  ));
}

/** One choice of a few, saved as it is picked. */
function ChoiceRow({
  label,
  hint,
  value,
  options,
  busy,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  options: { value: string; label: string }[];
  busy: boolean;
  onChange: (value: string) => Promise<void>;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 first:pt-0">
      <div className="min-w-0 flex-1 basis-56">
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="mt-0.5 text-xs text-ink-soft">{hint}</p>
      </div>
      <Select aria-label={label} className="min-h-11 w-full sm:w-52" value={value} disabled={busy} onChange={(e) => void onChange(e.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );
}

/** Site settings → Languages: the language the store opens in, its button, and how numbers read. Each change saves at once. */
export function ShopperLanguageSection() {
  const { t, busy, display, templateHeader, change } = useShopperDisplay();

  return (
    <Section title={t.title} icon={IconGlobe} tone="green" description={t.description}>
      <div className="divide-y divide-line" data-slot="shopper-language">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium text-ink">{t.opensIn}</p>
              <HelpMark>{t.opensInHint}</HelpMark>
            </div>
          </div>
          <Segmented
            size="sm"
            value={display.locale}
            onChange={(locale) => {
              if (!busy) void change({ locale });
            }}
            label={t.opensIn}
            options={[
              { value: "ar", label: t.ar },
              { value: "en", label: t.en },
            ]}
          />
        </div>
        <label className="flex cursor-pointer items-start justify-between gap-3 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-ink">{t.button}</span>
            <span className="mt-0.5 block text-xs text-ink-soft">{templateHeader ? t.buttonHint : `${t.buttonHint} ${t.ownHeader}`}</span>
          </span>
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-primary"
            checked={display.localeSwitch}
            disabled={busy}
            onChange={(e) => void change({ localeSwitch: e.target.checked })}
          />
        </label>
        <SwitchRows
          busy={busy}
          rows={[
            [t.digits, t.digitsHint, display.digits === "latin", (on) => change({ digits: on ? "latin" : "auto" })],
            [t.whole, t.wholeHint, display.wholePrices, (on) => change({ wholePrices: on })],
          ]}
        />
      </div>
    </Section>
  );
}

/** Site settings → General: light or dark, and the bars a phone keeps in reach. Each change saves at once. */
export function ShopperLookSection() {
  const { t, busy, themeSettings, display, xsLook, templateHeader, change, write } = useShopperDisplay();
  const darkAlready = templateHeader && DARK_ALREADY.has(String(xsLook));
  const bar = (themeSettings as Blob | undefined)?.mobileToolbar === true;
  const toolbar = objectOf((themeSettings as Blob | undefined)?.toolbar);
  const floating = toolbar.style === "floating";
  const saved = objectOf(themeSettings);
  const about = saved.productAbout === "before" || saved.productAbout === "after" ? saved.productAbout : "product";
  const video = saved.videoFirst === true ? "first" : saved.videoAfterBuy === true ? "after" : "under";
  const badge = objectOf(saved.discountBadge);
  const badgeStyle = badge.style === "percent" || badge.style === "amount" ? badge.style : "own";
  const badgeMin = typeof badge.min === "number" ? badge.min : 0;
  /** With nothing chosen the badge leaves no trace in the settings. */
  const setBadge = (style: string, min: number) =>
    write((current) => ({ ...current, discountBadge: style === "own" && min === 0 ? undefined : { ...(style === "own" ? {} : { style }), min } }));

  return (
    <Section title={t.lookTitle} icon={IconPhoneDevice} tone="blue" description={t.lookDescription}>
      <div className="divide-y divide-line" data-slot="shopper-look">
        {/* Where every store is light the storefront reads neither: a switch that does nothing is not offered. */}
        {!STORE_ALWAYS_LIGHT_ENABLED && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-ink">{t.looksIn}</p>
                  {!darkAlready && <HelpMark>{t.looksInHint}</HelpMark>}
                </div>
                {darkAlready && <p className="mt-0.5 text-xs text-ink-soft">{t.darkAlready}</p>}
              </div>
              {!darkAlready && (
                <Segmented
                  size="sm"
                  value={display.colorMode}
                  onChange={(colorMode) => {
                    if (!busy) void change({ colorMode });
                  }}
                  label={t.looksIn}
                  options={[
                    { value: "light", label: t.light },
                    { value: "dark", label: t.dark },
                  ]}
                />
              )}
            </div>
            {!darkAlready && (
              <label className="flex cursor-pointer items-start justify-between gap-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-ink">{t.modeButton}</span>
                  <span className="mt-0.5 block text-xs text-ink-soft">{templateHeader ? t.modeButtonHint : `${t.modeButtonHint} ${t.ownMode}`}</span>
                </span>
                <input
                  type="checkbox"
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  checked={display.colorModeSwitch}
                  disabled={busy}
                  onChange={(e) => void change({ colorModeSwitch: e.target.checked })}
                />
              </label>
            )}
          </>
        )}
        <ChoiceRow
          label={t.about}
          hint={t.aboutHint}
          busy={busy}
          value={about}
          onChange={(place) => write((current) => ({ ...current, productAbout: place === "product" ? undefined : place }))}
          options={[
            { value: "product", label: t.aboutProduct },
            { value: "before", label: t.aboutBefore },
            { value: "after", label: t.aboutAfter },
          ]}
        />
        <ChoiceRow
          label={t.video}
          hint={t.videoHint}
          busy={busy}
          value={video}
          onChange={(place) => write((current) => ({ ...current, videoFirst: place === "first" || undefined, videoAfterBuy: place === "after" || undefined }))}
          options={[
            { value: "under", label: t.videoUnder },
            { value: "first", label: t.videoFirst },
            { value: "after", label: t.videoAfterBuy },
          ]}
        />
        <ChoiceRow
          label={t.badge}
          hint={t.badgeHint}
          busy={busy}
          value={badgeStyle}
          onChange={(style) => setBadge(style, badgeMin)}
          options={[
            { value: "own", label: t.badgeOwn },
            { value: "percent", label: t.badgePercent },
            { value: "amount", label: t.badgeAmount },
          ]}
        />
        <ChoiceRow
          label={t.badgeMin}
          hint={t.badgeMinHint}
          busy={busy}
          value={String(badgeMin)}
          onChange={(min) => setBadge(badgeStyle, Number(min))}
          options={[...new Set([0, 5, 10, 15, 20, badgeMin])].sort((a, b) => a - b).map((n) => ({ value: String(n), label: n === 0 ? t.badgeAny : fmt(t.badgeFrom, { n }) }))}
        />
        <SwitchRows
          busy={busy}
          rows={[
            [t.buyBar, t.buyBarHint, objectOf((themeSettings as Blob | undefined)?.buyBar).style === "card", (on) => write((current) => ({ ...current, buyBar: { ...objectOf(current.buyBar), style: on ? "card" : "plain" } }))],
            [t.cartSuggestions, t.cartSuggestionsHint, (themeSettings as Blob | undefined)?.cartSuggestions === true, (on) => write((current) => ({ ...current, cartSuggestions: on }))],
            [t.deliveryDays, t.deliveryDaysHint, (themeSettings as Blob | undefined)?.deliveryDays === true, (on) => write((current) => ({ ...current, deliveryDays: on }))],
            [t.quietReviews, t.quietReviewsHint, saved.quietReviews === true, (on) => write((current) => ({ ...current, quietReviews: on || undefined }))],
            [t.toolbar, t.toolbarHint, bar, (on) => write((current) => ({ ...current, mobileToolbar: on }))],
            ...(bar
              ? ([[t.floating, t.floatingHint, floating, (on) => write((current) => ({ ...current, toolbar: { ...objectOf(current.toolbar), style: on ? "floating" : "plain" } }))]] satisfies SwitchRow[])
              : []),
          ]}
        />
        {bar && floating && (
          <OfferButtonFields
            saved={objectOf(toolbar.offer)}
            busy={busy}
            t={t}
            onSave={(offer) =>
              void write((current) => {
                const { offer: _was, ...kept } = objectOf(current.toolbar);
                return { ...current, toolbar: offer ? { ...kept, offer } : kept };
              })
            }
          />
        )}
      </div>
    </Section>
  );
}
