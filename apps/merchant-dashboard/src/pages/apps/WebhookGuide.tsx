import { Card } from "@store-builder/ui";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { Screen, Step } from "./GoogleSheetsSetup";

const STRINGS = {
  en: {
    title: "How to connect it",
    zapier: "In Zapier, create a Zap that starts with",
    make: "In Make, create a scenario that starts with",
    n8n: "In n8n, add a node that receives POST, activate the workflow and take its Production URL:",
    custom: "In the other system, find where it receives data on a web address: it is called webhook, callback or incoming URL.",
    copy: "Copy the address it gives you.",
    add: "Press “Add endpoint” below, paste the address and choose the events you want.",
    test: "Press “Send test”, then make a trial order so the app sees real data.",
    secret: "The address is a secret: whoever has it can send to it, and yours receives your customers' details.",
  },
  ar: {
    title: "طريقة الربط",
    zapier: "في Zapier، أنشئ Zap يبدأ بـ",
    make: "في Make، أنشئ سيناريو يبدأ بـ",
    n8n: "في n8n، أضف عقدة تستقبل POST وفعّل المسار وخذ رابط Production:",
    custom: "في النظام الآخر، ابحث عن مكان استقبال البيانات على رابط: يسمى webhook أو callback أو incoming URL.",
    copy: "انسخ الرابط الذي يعطيك إياه.",
    add: "اضغط «إضافة رابط» في الأسفل، والصق الرابط واختر الأحداث التي تريدها.",
    test: "اضغط «إرسال تجربة»، ثم أنشئ طلبًا تجريبيًا ليرى التطبيق بيانات حقيقية.",
    secret: "الرابط سر: من يملكه يستطيع الإرسال إليه، ورابطك يستقبل بيانات عملائك.",
  },
} satisfies Messages;

/** Where each app gives its address; written on its own screen. */
const WHERE = { zapier: "Webhooks by Zapier → Catch Hook", make: "Webhooks → Custom webhook", n8n: "Webhook" } as const;

/** The steps before the address is added (StoreWebhooks, under this card). */
export function WebhookGuide({ app }: { app: "zapier" | "make" | "n8n" | "webhooks" }) {
  const t = useT(STRINGS);
  return (
    <Card className="gap-0 p-4 sm:p-5">
      <h2 className="text-base font-semibold text-ink">{t.title}</h2>
      <ol className="mt-4 space-y-3.5">
        <Step n={1}>{app === "webhooks" ? t.custom : <>{t[app]} <Screen>{WHERE[app]}</Screen></>}</Step>
        <Step n={2}>{t.copy}</Step>
        <Step n={3}>{t.add}</Step>
        <Step n={4}>{t.test}</Step>
      </ol>
      <p className="mt-4 border-t border-line pt-3.5 text-[13px] leading-5 text-ink-soft">{t.secret}</p>
    </Card>
  );
}
