import type { Locale } from "@/i18n/LocaleContext";
import { APPS_ENABLED } from "@/lib/features";
import type { HelpQuestion } from "./helpTopics";
import type { HelpReply } from "./helpReplies";

/**
 * The guides and answers whose way changed with the app library
 * (lib/features APPS_ENABLED): what became an app is opened from Apps, and from
 * nowhere else. Only what differs is written here; the rest of the guide stays
 * as it is in helpTopics.ts and helpReplies.ts.
 *
 * The pictures of these guides are of the pages themselves, which did not move:
 * the ones that show a page that is gone say `picture: false`.
 */

type Text = Record<Locale, string>;
interface GuideChange {
  /** The steps this way starts with, in place of the guide's first `skip` (1). */
  first: Record<Locale, string[]>;
  skip?: number;
  to?: string;
  picture?: false;
}

const GUIDES: Readonly<Record<string, GuideChange>> = {
  discount: { first: { en: ["Open «Discounts»."], ar: ["افتح «الخصومات»."] } },
  bundles: { first: { en: ["Open «Apps», then «Bundles»."], ar: ["افتح «التطبيقات» ثم «الباقات»."] } },
  offers: {
    first: { en: ["Open «Apps», then «Offers & loyalty»."], ar: ["افتح «التطبيقات» ثم «العروض والولاء»."] },
    skip: 2,
    to: "/apps?type=sell",
    picture: false,
  },
  "gift-cards": { first: { en: ["Open «Apps», then «Gift cards»."], ar: ["افتح «التطبيقات» ثم «بطاقات الهدايا»."] } },
  loyalty: { first: { en: ["Open «Apps», then «Loyalty & rewards»."], ar: ["افتح «التطبيقات» ثم «الولاء والمكافآت»."] } },
  payments: {
    first: { en: ["Open «Apps», then «InstaPay» or «Mobile wallets»."], ar: ["افتح «التطبيقات» ثم «InstaPay» أو «محافظ الموبايل»."] },
    to: "/apps?type=payments",
    picture: false,
  },
  reviews: { first: { en: ["Open «Apps», then «Reviews»."], ar: ["افتح «التطبيقات» ثم «التقييمات»."] } },
  "product-questions": { first: { en: ["Open «Apps», then «Product questions»."], ar: ["افتح «التطبيقات» ثم «أسئلة المنتجات»."] } },
  "size-charts": { first: { en: ["Open «Apps», then «Size charts»."], ar: ["افتح «التطبيقات» ثم «جداول المقاسات»."] } },
  digital: { first: { en: ["Open «Apps», then «Digital products»."], ar: ["افتح «التطبيقات» ثم «المنتجات الرقمية»."] } },
  courses: { first: { en: ["Open «Apps», then «Courses»."], ar: ["افتح «التطبيقات» ثم «الكورسات»."] } },
  shoppable: {
    first: {
      en: ["A picture with your products marked on it: the customer taps one and goes to it.", "Open «Apps», then «Shoppable images», and press «New image»."],
      ar: ["صورة عليها منتجاتك متعلّم مكانها: العميل يدوس على المنتج يروحله.", "افتح «التطبيقات» ثم «الصور التفاعلية»، واضغط «صورة جديدة»."],
    },
    skip: 2,
  },
  blog: { first: { en: ["Open «Apps», then «Blog»."], ar: ["افتح «التطبيقات» ثم «المدونة»."] } },
  pixels: {
    first: {
      en: ["Open «Apps», then «Pixels & tracking».", "Choose Meta, TikTok, or the platform you advertise on, and add its pixel."],
      ar: ["افتح «التطبيقات» ثم «البيكسلات والتتبع».", "اختر Meta أو TikTok أو المنصة التي تعلن عليها، وأضف البيكسل."],
    },
    skip: 2,
    to: "/apps?type=pixels",
    picture: false,
  },
  automations: {
    first: { en: ["Open «Apps», then «Automations», and press «Connect WhatsApp» once."], ar: ["افتح «التطبيقات» ثم «الأتمتة»، واضغط «ربط واتساب» مرة واحدة."] },
  },
  "whatsapp-message": {
    first: { en: ["Open «Apps», then «WhatsApp Business»."], ar: ["افتح «التطبيقات» ثم «واتساب للأعمال»."] },
    to: "/apps/whatsapp",
    picture: false,
  },
  developers: {
    first: {
      en: ["Open «Apps»: «API keys» makes a key, and «Any other app» sends your store's events to a link."],
      ar: ["افتح «التطبيقات»: من «مفاتيح API» تنشئ مفتاحًا، ومن «أي تطبيق آخر» ترسل أحداث متجرك إلى رابط."],
    },
    skip: 2,
    to: "/apps?type=connect",
    picture: false,
  },
};

const REPLIES: Readonly<Record<string, { answer: Text; to: string }>> = {
  "thank-you-page": {
    answer: {
      en: "Yes: «Thank-you page» in «Site settings». You can also show an offer there: «Post-purchase upsell» in «Apps».",
      ar: "نعم: «صفحة الشكر» في «إعدادات الموقع». ويمكنك أيضًا عرض منتج إضافي هناك: «عرض بعد الشراء» في «التطبيقات».",
    },
    to: "/store-settings",
  },
  upsell: {
    answer: {
      en: "From «Apps», open «Post-purchase upsell»: the customer adds it with one press on the thank-you page, to the same order.",
      ar: "من «التطبيقات» افتح «عرض بعد الشراء»: يضيفه العميل بضغطة واحدة في صفحة الشكر، إلى نفس الطلب.",
    },
    to: "/offers/upsells",
  },
  "free-shipping": {
    answer: {
      en: "In «Shipping & Tax» under Settings, write the amount in «Free shipping from»: the cart shows the customer how much is left.",
      ar: "في «الشحن والضرائب» ضمن الإعدادات اكتب المبلغ في «الشحن مجاني ابتداءً من»، وتعرض السلة للعميل المتبقي.",
    },
    to: "/shipping",
  },
  "exit-popup": {
    answer: {
      en: "Yes: «Exit popup» in «Apps» shows a last coupon to a visitor about to leave.",
      ar: "نعم: «نافذة الخروج» في «التطبيقات» تعرض كوبونًا أخيرًا لزائر على وشك المغادرة.",
    },
    to: "/offers/exit-popup",
  },
  courier: {
    answer: {
      en: "In «Apps», open your shipping company and connect your account; then a confirmed order can be booked with them from its page.",
      ar: "في «التطبيقات» افتح شركة الشحن واربط حسابك، وبعدها يمكن حجز الطلب المؤكد معها من صفحته.",
    },
    to: "/apps?type=shipping",
  },
  "pixel-not-working": {
    answer: {
      en: "Open it in «Apps» and check that its number is the same as in your ads account and that it is on. Then open your store yourself, without an ad blocker, and look at the ad platform's own events page: they can take some minutes to show.",
      ar: "افتحه في «التطبيقات» وراجع أن رقمه مطابق لرقمه في حساب الإعلانات وأنه مفعّل. ثم افتح متجرك بنفسك من متصفح بلا مانع إعلانات، وانظر صفحة الأحداث في منصة الإعلانات: قد تتأخر بضع دقائق.",
    },
    to: "/apps?type=pixels",
  },
  "ai-assistant": {
    answer: {
      en: "Yes. In «Apps», open «Claude» or «ChatGPT»: copy the connection address into your assistant, press Connect, and choose what it may do. It never sees customers' details, and you can disconnect it there at any time.",
      ar: "نعم. في «التطبيقات» افتح «Claude» أو «ChatGPT»: انسخ رابط الاتصال إلى المساعد، واضغط ربط، واختر المسموح له. لا يرى بيانات العملاء، ويمكنك فصله من هناك في أي وقت.",
    },
    to: "/apps?type=ai",
  },
};

/** The guide as it goes while the library is on; itself while it is off. */
export function guideInApps(question: HelpQuestion): HelpQuestion {
  const change = APPS_ENABLED ? GUIDES[question.id] : undefined;
  if (!change) return question;
  const skip = change.skip ?? 1;
  return {
    ...question,
    steps: { en: [...change.first.en, ...question.steps.en.slice(skip)], ar: [...change.first.ar, ...question.steps.ar.slice(skip)] },
    to: change.to ?? question.to,
    shot: change.picture === false ? undefined : question.shot,
  };
}

/** The answer as it goes while the library is on; itself while it is off. */
export function replyInApps(reply: HelpReply): HelpReply {
  const change = APPS_ENABLED ? REPLIES[reply.id] : undefined;
  return change ? { ...reply, ...change } : reply;
}
