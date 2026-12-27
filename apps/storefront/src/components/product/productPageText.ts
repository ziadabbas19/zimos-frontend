import { withDigits } from "@/lib/digits";
import type { Locale } from "@/lib/i18n";
import { pickText } from "@/lib/i18n";
import type { MoneyFormat } from "@/lib/moneyFormat";
import { chooseWords } from "@/lib/optionWords";

/**
 * Strings of the product page pieces added (countdown, option
 * pickers, product content, buy-now). Kept beside the components instead of
 * in lib/i18n.ts, which every lane edits.
 */
const TEXT = {
  en: {
    offerEnds: "Offer ends in",
    days: "days",
    hours: "hrs",
    minutes: "min",
    seconds: "sec",
    choose: (name: string) => chooseWords(`Choose ${name}`, name, "Choose"),
    soldOut: "out of stock",
    buyNow: "Buy now",
    buying: "One moment…",
    features: "Features",
    testimonials: "What customers say",
    ratingOf: (n: number) => `${n} out of 5`,
  },
  ar: {
    offerEnds: "ينتهي العرض خلال",
    days: "يوم",
    hours: "ساعة",
    minutes: "دقيقة",
    seconds: "ثانية",
    choose: (name: string) => chooseWords(`اختر ${name}`, name, "اختر"),
    soldOut: "نفدت الكمية",
    buyNow: "اشترِ الآن",
    buying: "لحظة واحدة…",
    features: "المميزات",
    testimonials: "آراء العملاء",
    ratingOf: (n: number) => `${n} من 5`,
  },
};

export type ProductPageText = (typeof TEXT)["en"];

/** `format` is how the store writes (lib/digits), from `useStore()`; a server component leaves it out. */
export function productPageText(locale: Locale, format?: MoneyFormat | null): ProductPageText {
  return withDigits(pickText(TEXT, locale), format);
}
