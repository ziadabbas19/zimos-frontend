import { Button, Card } from "@store-builder/ui";
import { ViewLink } from "@/components/ViewLink";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { TRACKING_PROVIDERS_ENABLED } from "@/lib/features";
import { ManualTrackingCard } from "@/pages/shipping/ManualTrackingCard";
import { Step } from "./GoogleSheetsSetup";

const STRINGS = {
  en: {
    title: "How it works",
    book: "Book the parcel in the company's own dashboard.",
    type: "Open the order, choose “Manual” under shipping, then type the company's name, the tracking number and its link.",
    follow: "Change the shipment's status on the order as the parcel moves.",
    orders: "Open the orders",
  },
  ar: {
    title: "طريقة الاستخدام",
    book: "احجز الشحنة من لوحة تحكم الشركة نفسها.",
    type: "افتح الطلب، واختر «يدوي» في الشحن، ثم اكتب اسم الشركة ورقم البوليصة ورابط التتبع.",
    follow: "غيّر حالة الشحنة من الطلب كلما تحركت.",
    orders: "فتح الطلبات",
  },
} satisfies Messages;

/** A company Zimos has no connection to: its shipments are made by hand on the order. */
export function OtherCourierGuide() {
  const t = useT(STRINGS);
  return (
    <div className="space-y-4">
      <Card className="gap-0 p-4 sm:p-5">
        <h2 className="text-base font-semibold text-ink">{t.title}</h2>
        <ol className="mt-4 space-y-3.5">
          <Step n={1}>{t.book}</Step>
          <Step n={2}>{t.type}</Step>
          <Step n={3}>{t.follow}</Step>
        </ol>
        <Button asChild variant="outline" className="mt-5 self-start">
          <ViewLink to="/orders">{t.orders}</ViewLink>
        </Button>
      </Card>
      {TRACKING_PROVIDERS_ENABLED && <ManualTrackingCard />}
    </div>
  );
}
