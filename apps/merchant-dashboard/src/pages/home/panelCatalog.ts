import {
  IconAnnounce,
  IconClock,
  IconDevices,
  IconFilter,
  IconFunnels,
  IconLostOrders,
  IconOffers,
  IconOrders,
  IconPacked,
  IconPlace,
  IconProducts,
  type IconComponent,
} from "@/components/icons";
import type { Locale } from "@/i18n/LocaleContext";

/**
 * The tables the Home page can show. The ids are the server's
 * (dashboard/homePanels.js), which decides who may read which; the words and
 * the page behind each one are kept here.
 */
export type PanelId =
  | "recent_orders"
  | "open_orders"
  | "order_outcomes"
  | "lost_orders"
  | "top_products"
  | "sources"
  | "governorates"
  | "conversion"
  | "offers"
  | "funnels"
  | "devices";

export interface PanelEntry {
  id: PanelId;
  icon: IconComponent;
  title: Record<Locale, string>;
  /** The page with all of it. */
  to: string;
}

export const PANEL_CATALOG: PanelEntry[] = [
  { id: "recent_orders", icon: IconOrders, title: { en: "Recent orders", ar: "أحدث الطلبات" }, to: "/orders" },
  { id: "open_orders", icon: IconClock, title: { en: "Orders still open", ar: "الطلبات المفتوحة الآن" }, to: "/orders" },
  { id: "order_outcomes", icon: IconPacked, title: { en: "How orders ended", ar: "ما انتهت إليه الطلبات" }, to: "/orders" },
  { id: "lost_orders", icon: IconLostOrders, title: { en: "Lost orders", ar: "الطلبات الضائعة" }, to: "/abandoned-carts" },
  { id: "top_products", icon: IconProducts, title: { en: "Top products", ar: "المنتجات الأكثر مبيعًا" }, to: "/catalog" },
  { id: "sources", icon: IconAnnounce, title: { en: "Top traffic sources", ar: "أهم مصادر الزيارات" }, to: "/analytics/attribution" },
  { id: "governorates", icon: IconPlace, title: { en: "Top governorates", ar: "أكثر المحافظات شراءً" }, to: "/analytics" },
  { id: "conversion", icon: IconFilter, title: { en: "Conversion funnel", ar: "قمع التحويل" }, to: "/analytics/web" },
  { id: "offers", icon: IconOffers, title: { en: "Offers and upsells", ar: "العروض والبيع الإضافي" }, to: "/offers" },
  { id: "funnels", icon: IconFunnels, title: { en: "Top funnels", ar: "أفضل مسارات البيع" }, to: "/funnels" },
  { id: "devices", icon: IconDevices, title: { en: "Devices", ar: "الأجهزة" }, to: "/analytics/web" },
];

/** What a member who never chose sees: the server's default, for the moment before its answer is in. */
export const DEFAULT_PANEL_IDS: PanelId[] = ["recent_orders", "top_products", "sources", "governorates"];

const BY_ID = new Map<string, PanelEntry>(PANEL_CATALOG.map((entry) => [entry.id, entry]));

/** The tables of `ids`, in that order; one this build does not know is left out. */
export const panelsOf = (ids: readonly string[]): PanelEntry[] => ids.flatMap((id) => BY_ID.get(id) ?? []);

/** `ids` with the table at `index` turned into `next`. One that is on the page already changes places with it. */
export function withPanel(ids: readonly string[], index: number, next: string): string[] {
  return ids.map((id, i) => (i === index ? next : id === next ? ids[index] : id));
}
