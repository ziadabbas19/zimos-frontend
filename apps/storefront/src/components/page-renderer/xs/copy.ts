import { withDigits } from "@/lib/digits";
import type { Locale } from "@/lib/i18n";
import { requestMoneyFormat } from "@/lib/moneyFormat";
import type { XsGridCopy } from "./XsProductGrid";

const AR = { prev: "السابق", next: "التالي", noProducts: "لا توجد منتجات في هذه المجموعة بعد.", view: "نظرة سريعة", all: "كل المنتجات", search: "بحث", searchPlaceholder: "ابحث عن منتج", loadMore: "تحميل المزيد", tabs: "الأقسام", open: "عرض المنتج", close: "إغلاق", openSlide: "افتح", byNeed: "تسوّق حسب احتياجك", openProduct: "افتح المنتج", watchOn: "شاهده على {site}", };
const EN = { prev: "Previous", next: "Next", noProducts: "No products in this collection yet.", view: "Quick View", all: "All Products", search: "Search", searchPlaceholder: "Search", loadMore: "Load More", tabs: "Categories", open: "View product", close: "Close", openSlide: "Open", byNeed: "Shop by need", openProduct: "Open the product", watchOn: "Watch it on {site}", };

/** The words the template bands draw themselves (arrows, empty bands, the product grid's controls), in the store's language and the way it writes (lib/digits). */
export const xsCopy = (locale: Locale) => withDigits(locale === "ar" ? AR : EN, requestMoneyFormat());

/** The newsletter line's own words: the band's and the footer's (components/xs/XsFooter). */
export const NEWSLETTER = {
  ar: { placeholder: "بريدك الإلكتروني", subscribe: "اشترك", form: { sending: "جارٍ الإرسال…", sent: "تم اشتراكك. شكرًا لك.", error: "تعذّر الاشتراك. حاول مرة أخرى.", needEmail: "اكتب بريدًا إلكترونيًا صحيحًا." } },
  en: { placeholder: "Your email address", subscribe: "Subscribe", form: { sending: "Sending…", sent: "You're subscribed. Thank you.", error: "We couldn't subscribe you. Try again.", needEmail: "Enter a valid email address." } },
};

/** What an empty band says in the editor: to the merchant, so never in the shopper's manner. */
export const emptyBandHint = (band: "slides" | "banners" | "reels", locale: Locale) =>
  locale === "ar"
    ? { slides: "أضف صورة واحدة على الأقل للسلايدر.", banners: "أضف بانرًا واحدًا على الأقل.", reels: "أضف فيديوهات منتجاتك هنا. القسم لا يظهر للعملاء حتى تضيف واحدًا." }[band]
    : { slides: "Add at least one picture to the slider.", banners: "Add at least one banner.", reels: "Add videos of your products here. Shoppers don't see this section until it has one." }[band];

/** A band with no products, in the editor only: the store leaves it out, and the merchant should know. */
export const noProductsYet = (locale: Locale) =>
  locale === "ar"
    ? "لا توجد منتجات في هذه المجموعة بعد. القسم لا يظهر للعملاء حتى تضيف منتجات."
    : "No products in this collection yet. Shoppers don't see this section until it has some.";

/** The product grid's own words with nothing of the merchant's: the store's pages (components/xs/XsShopGrid). */
export function xsGridCopy(locale: Locale): XsGridCopy {
  const t = xsCopy(locale);
  return { search: t.search, searchPlaceholder: t.searchPlaceholder, loadMore: t.loadMore, view: t.view, empty: t.noProducts, tabs: t.tabs, open: t.open, close: t.close, prev: t.prev, next: t.next };
}
