import { withDigits } from "@/lib/digits";
import { pickText, type Locale } from "@/lib/i18n";
import type { MoneyFormat } from "@/lib/moneyFormat";
import { chooseWords } from "@/lib/optionWords";

/**
 * The shopper's words for combos (products sold together at one price): the
 * product page's cards, the cart's combo lines and the thank-you page. Kept
 * beside the components instead of in lib/i18n.ts, which every lane edits.
 */
const TEXT = {
  en: {
    title: "Buy it as a combo",
    badge: "Combo",
    contents: "In this combo",
    choose: (names: string[]) => chooseWords(`Choose ${names.join(" and ")}`, names.join(""), "Choose an option"),
    chooseFor: (product: string) => `Option for ${product}`,
    missingProduct: "A product that's no longer available",
    soldOut: "Out of stock",
    separately: "Bought separately:",
    save: (amount: string) => `You save ${amount}`,
    add: "Add the combo to cart",
    adding: "Adding…",
    added: "Added to cart",
    addFailed: "Couldn't add the combo to your cart. Try again.",
    pickFirst: "Choose an option for each product first.",
    gone: "This combo is no longer available.",
    lineUnavailable: "This combo is no longer available. Remove it from your cart.",
    checkoutBlocked: "A combo in your cart is no longer available. Remove it to place your order.",
    partOf: (name: string) => `Part of the combo: ${name}`,
  },
  ar: {
    title: "اشترِه ضمن طقم",
    badge: "طقم",
    contents: "محتويات الطقم",
    choose: (names: string[]) => chooseWords(`اختر ${names.join(" و")}`, names.join(""), "اختر"),
    chooseFor: (product: string) => `اختيارك من ${product}`,
    missingProduct: "منتج لم يعد متاحًا",
    soldOut: "نفدت الكمية",
    separately: "السعر عند شرائها منفردة:",
    save: (amount: string) => `ستوفّر ${amount}`,
    add: "أضف الطقم إلى السلة",
    adding: "جارٍ الإضافة…",
    added: "تمت الإضافة إلى السلة",
    addFailed: "تعذّرت إضافة الطقم إلى السلة. حاول مرة أخرى.",
    pickFirst: "حدّد خيارات كل منتج أولًا.",
    gone: "هذا الطقم لم يعد متاحًا.",
    lineUnavailable: "هذا الطقم لم يعد متاحًا. أزله من السلة.",
    checkoutBlocked: "في السلة طقم لم يعد متاحًا. أزله لإكمال الطلب.",
    partOf: (name: string) => `من طقم: ${name}`,
  },
  fr: {
    title: "Achetez-le en pack",
    badge: "Pack",
    contents: "Dans ce pack",
    choose: (names: string[]) => chooseWords(`Choisissez ${names.join(" et ")}`, names.join(""), "Choisissez une option"),
    chooseFor: (product: string) => `Option pour ${product}`,
    missingProduct: "Un produit qui n'est plus disponible",
    soldOut: "Épuisé",
    separately: "Achetés séparément :",
    save: (amount: string) => `Vous économisez ${amount}`,
    add: "Ajouter le pack au panier",
    adding: "Ajout…",
    added: "Ajouté au panier",
    addFailed: "Impossible d'ajouter le pack au panier. Veuillez réessayer.",
    pickFirst: "Choisissez d'abord une option pour chaque produit.",
    gone: "Ce pack n'est plus disponible.",
    lineUnavailable: "Ce pack n'est plus disponible. Retirez-le de votre panier.",
    checkoutBlocked: "Un pack de votre panier n'est plus disponible. Retirez-le pour passer la commande.",
    partOf: (name: string) => `Fait partie du pack : ${name}`,
  },
};

export type ComboText = (typeof TEXT)["en"];

/** `format` is how the store writes (lib/digits), from `useStore()`; a server component leaves it out. */
export function comboText(locale: Locale, format?: MoneyFormat | null): ComboText {
  return withDigits(pickText(TEXT, locale), format);
}
