/**
 * What an imported template's band is called in the library: what it does for
 * the store, never its template's number («Slider 01»). The bands that do the
 * same job in several templates share one name, so the library shows them as
 * one card with its other designs behind it (kinds.ts).
 *
 * Read by xsBlocks.ts, which holds the templates. A name no line gives stays
 * the template's own, without the number.
 */

type Name = { label: string; labelAr: string };

const OFFER_PICTURE: Name = { label: "Offer with a picture", labelAr: "عرض بصورة" };
const PICTURE_TEXT: Name = { label: "Picture beside text", labelAr: "صورة بجانب نص" };
const BOOKING: Name = { label: "Booking form", labelAr: "نموذج حجز" };
const MENU: Name = { label: "Food menu", labelAr: "قائمة الطعام" };

/** By kind of band; `only` names the ones that do another job. */
const NAMES: Record<string, { all?: Name; only?: Record<string, Name | null> }> = {
  xs_slider: { all: { label: "Picture slider", labelAr: "سلايدر صور" }, only: { "Book a table": null } },
  xs_hero: { all: { label: "Main banner", labelAr: "الواجهة الرئيسية" } },
  xs_title: { all: { label: "Page title", labelAr: "عنوان الصفحة" }, only: { "Photo banner": null } },
  xs_banners: {
    all: { label: "Shop by category", labelAr: "تسوق حسب القسم" },
    only: { Offers: { label: "Offer cards", labelAr: "بطاقات عروض" }, "Offer cards": null, "Numbered steps": null },
  },
  xs_products: {
    all: { label: "Your products", labelAr: "منتجاتك" },
    only: { Menu: MENU, "Menu grid": MENU, "Food menu": MENU, "Savings offers": null },
  },
  xs_showcase: { all: { label: "Featured products", labelAr: "منتجات مميزة" } },
  xs_minis: { all: { label: "Small product cards", labelAr: "بطاقات منتجات صغيرة" } },
  xs_features: { all: { label: "Reasons to buy", labelAr: "أسباب الشراء منك" } },
  xs_split: {
    all: PICTURE_TEXT,
    only: { Offer: OFFER_PICTURE, Deal: OFFER_PICTURE, "Hot deal": OFFER_PICTURE, Sale: OFFER_PICTURE, "Offer with a list": null },
  },
  xs_story: { all: { label: "Your story", labelAr: "قصة متجرك" }, only: { "Product stories": null, Timeline: null, Letter: null } },
  xs_quotes: { all: { label: "Customer reviews", labelAr: "آراء العملاء" } },
  xs_newsletter: { all: { label: "Email sign-up", labelAr: "الاشتراك بالبريد" } },
  xs_posts: { all: { label: "Articles", labelAr: "مقالات" }, only: { Events: null } },
  xs_gallery: { all: { label: "Picture gallery", labelAr: "معرض صور" }, only: { "Brand logos": { label: "Brand logos", labelAr: "شعارات الماركات" }, About: null } },
  xs_contact: { all: { label: "Contact form", labelAr: "نموذج تواصل" }, only: { "Book a table": BOOKING, Reservation: BOOKING } },
  xs_team: { all: { label: "Your team", labelAr: "فريق العمل" }, only: { Chefs: null } },
};

const NUMBER = /\s+(?:[0-9]{2}|[٠-٩]{2})$/u;

export function bandName(type: string, label: string, labelAr: string): Name {
  const own = { label: label.replace(NUMBER, ""), labelAr: labelAr.replace(NUMBER, "") };
  const names = NAMES[type];
  const only = names?.only?.[own.label];
  if (only !== undefined) return only ?? own;
  return names?.all ?? own;
}
