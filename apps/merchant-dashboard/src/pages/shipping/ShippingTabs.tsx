import { useMemo } from "react";
import { IconPercent, IconPlug, IconShipping, IconSliders } from "@/components/icons";
import type { SettingsSectionDef } from "@/components/settings";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { APPS_ENABLED } from "@/lib/features";

export const SHIPPING_SECTION_STRINGS = {
  en: {
    rates: "Shipping prices",
    options: "Shipping options",
    carriers: "Shipping companies",
    taxes: "Taxes",
    ratesHint: "What customers pay for shipping. The checkout shows it once the customer picks a governorate, and the order is charged the same.",
    optionsHint: "The ways of delivery a shopper chooses between at checkout: standard, express, branch pickup. Standard always costs your normal shipping price; with no other option the checkout shows no choice.",
    carriersHint: "The courier companies your store books shipments with.",
    taxesHint: "Whether tax is charged, and the rates applied at checkout.",
    search: "Search the shipping settings…",
  },
  ar: {
    rates: "أسعار الشحن",
    options: "خيارات الشحن",
    carriers: "شركات الشحن",
    taxes: "الضرائب",
    ratesHint: "ما يدفعه العميل مقابل الشحن. تعرضه صفحة الدفع بمجرد اختيار المحافظة، ويُحاسَب الطلب عليه نفسه.",
    optionsHint: "طرق التوصيل التي يختار العميل بينها عند إتمام الشراء: عادي، سريع، استلام من الفرع. الشحن العادي دائمًا بسعر الشحن المعتاد؛ وبدون خيارات أخرى لا تعرض صفحة الطلب أي اختيار.",
    carriersHint: "شركات الشحن التي يحجز متجرك شحناته معها.",
    taxesHint: "هل تُحتسب ضريبة، والنسب التي تُطبَّق عند إتمام الشراء.",
    search: "ابحث في إعدادات الشحن…",
  },
} satisfies Messages;

export const SHIPPING_TABS = ["rates", "options", "carriers", "taxes"] as const;
export type ShippingTab = (typeof SHIPPING_TABS)[number];

export const SHIPPING_ICONS = { rates: IconShipping, options: IconSliders, carriers: IconPlug, taxes: IconPercent } as const;
/** The sections on the page: the shipping companies are apps while the library is on (lib/features), and set up there. */
export const SHOWN_SHIPPING_TABS: readonly ShippingTab[] = SHIPPING_TABS.filter((id) => !(APPS_ENABLED && id === "carriers"));

const TONES = { rates: "blue", options: "purple", carriers: "orange", taxes: "green" } as const;

/** What the search also finds each section by, in both languages: the list's own search and the dashboard's (lib/search/siteIndex.ts). */
export const SHIPPING_KEYWORDS: Record<ShippingTab, readonly string[]> = {
  rates: ["shipping price", "delivery fee", "governorates", "delivery areas", "zones", "couriers", "pickup", "working hours", "free shipping", "سعر الشحن", "شحن مجاني", "مصاريف الشحن", "المحافظات", "مناطق التوصيل", "المناديب", "الاستلام من المتجر", "ساعات العمل"],
  options: ["delivery options", "express", "standard", "free shipping", "طرق التوصيل", "شحن مجاني", "سريع"],
  carriers: ["bosta", "j&t", "courier company", "waybill", "بوسطة", "شركة شحن", "بوليصة"],
  taxes: ["tax", "vat", "rates", "ضريبة", "القيمة المضافة", "ضرائب"],
};

/**
 * The shipping page's sections, kept in the URL (?tab=, the values it always
 * had) so a link opens the right one. With none in the address a desktop opens
 * the first and a phone shows the list.
 */
export function useShippingSections(): { sections: SettingsSectionDef[]; searchPlaceholder: string } {
  const t = useT(SHIPPING_SECTION_STRINGS);
  const sections = useMemo<SettingsSectionDef[]>(
    () =>
      SHOWN_SHIPPING_TABS.map((id) => ({
        id,
        label: t[id],
        description: t[`${id}Hint`],
        icon: SHIPPING_ICONS[id],
        tone: TONES[id],
        keywords: [...SHIPPING_KEYWORDS[id]],
      })),
    [t]
  );
  return { sections, searchPlaceholder: t.search };
}

/** The section an id names; anything else (or none) reads as the first. */
export function shippingTabOf(id: string | null): ShippingTab {
  return (SHOWN_SHIPPING_TABS as readonly string[]).includes(id ?? "") ? (id as ShippingTab) : "rates";
}
