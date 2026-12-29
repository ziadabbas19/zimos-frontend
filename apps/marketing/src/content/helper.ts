import type { Question } from "@/content/home";
import type { Locale } from "@/i18n/config";

/**
 * What the assistant in the site's corner says (components/helper.tsx). His
 * answers are written ones: the home page's questions (content/home `faq`),
 * and the few below that the page answers with a section of its own. They are
 * chosen by lib/helper-match.ts from the words typed; nothing is sent anywhere.
 */

interface HelperWords {
  /** The button in the corner, and the window's name. */
  open: string;
  title: string;
  hint: string;
  close: string;
  hello: string;
  placeholder: string;
  send: string;
  thanks: string;
  /** Nothing written answers it. */
  none: string;
  contact: string;
}

export const HELPER_WORDS: Record<Locale, HelperWords> = {
  ar: {
    open: "اسأل مساعد ZIMOS",
    title: "مساعد ZIMOS",
    hint: "إجابات سريعة قبل أن تبدأ",
    close: "إغلاق المساعد",
    hello: "أهلا بك 👋 اختر سؤالا، أو اكتب سؤالك.",
    placeholder: "اكتب سؤالك",
    send: "إرسال",
    thanks: "على الرحب والسعة. هل لديك سؤال آخر؟",
    none: "ليست لدي إجابة عن هذا السؤال. راسلنا، وسيرد عليك فريقنا.",
    contact: "تواصل معنا",
  },
  en: {
    open: "Ask the ZIMOS assistant",
    title: "ZIMOS assistant",
    hint: "Quick answers before you start",
    close: "Close the assistant",
    hello: "Hello 👋 Pick a question, or type your own.",
    placeholder: "Type your question",
    send: "Send",
    thanks: "You're welcome. Anything else?",
    none: "I don't have an answer to that one. Write to us and our team will reply.",
    contact: "Contact us",
  },
};

/** Said first, before the page's own questions. A full address in `href` leaves the site. */
export const HELPER_TOPICS: Record<Locale, Question[]> = {
  ar: [
    {
      question: "كيف أنشئ متجري؟",
      answer: "أنشئ حسابك، واختر قالبا، وأضف منتجاتك، ثم عاين المتجر كاملا. كل هذا دون برمجة ودون بطاقة بنكية.",
      link: { label: "أنشئ متجرك", href: "https://app.zimos.co/register" },
    },
    {
      question: "كم السعر؟",
      answer: "تختار اشتراكا شهريا أو سنويا، أو تدفع رسوما عن كل طلب. الأسعار وما تشمله كل خطة في صفحة الأسعار.",
      link: { label: "الأسعار", href: "/pricing" },
    },
    {
      question: "أين أرى القوالب؟",
      answer: "في الصفحة الرئيسية. اختر مجال متجرك وشاهد القالب على الكمبيوتر والهاتف، ثم غير ألوانه وصوره ونصوصه.",
      link: { label: "القوالب", href: "/#templates" },
    },
    {
      question: "كيف أربط إعلاناتي؟",
      answer: "تربط حسابات Meta وTikTok وSnapchat وGoogle من لوحة التحكم، فتصل إليها الزيارات والطلبات، وتضيف رابط منتجاتك إلى حسابك الإعلاني.",
      link: { label: "التكاملات", href: "/#integrations" },
    },
  ],
  en: [
    {
      question: "How do I create my store?",
      answer: "Create your account, choose a template, add your products, then preview the whole store. No code and no card needed.",
      link: { label: "Create your store", href: "https://app.zimos.co/register" },
    },
    {
      question: "How much does it cost?",
      answer: "Choose a monthly or yearly subscription, or pay a fee per order. The prices and what each plan includes are on the pricing page.",
      link: { label: "Pricing", href: "/pricing" },
    },
    {
      question: "Where can I see the templates?",
      answer: "On the home page. Pick your kind of store and see its template on a computer and a phone. You can change its colors, pictures and words.",
      link: { label: "Templates", href: "/#templates" },
    },
    {
      question: "How do I connect my ads?",
      answer: "Connect Meta, TikTok, Snapchat and Google from the dashboard, so they receive your visits and orders, and add your product link to your ad account.",
      link: { label: "Integrations", href: "/#integrations" },
    },
  ],
};

/** The other words visitors use for each of those, in both languages and in Egyptian, in the same order. */
export const TOPIC_WORDS = [
  "ابدا ابتدي اعمل افتح اسجل تسجيل حساب جديد متجر استور موقع start begin open sign up register account build make store website",
  "سعر اسعار بكام كام تكلفه فلوس اشتراك باقه باقات خطه خطط شهري سنوي رخيص غالي price prices pricing plan plans monthly yearly fee fees cheap expensive",
  "قالب قوالب ثيم ثيمات تصميم تصميمات شكل اشكال الوان template templates theme themes design look colors colours",
  "اعلان اعلانات بيكسل كتالوج فيسبوك انستجرام ميتا تيك توك سناب جوجل تتبع ads ad pixel catalog facebook instagram meta tiktok snapchat google tracking",
];

/** The same for the home page's questions (content/home `faq.items`), in their order. */
export const FAQ_WORDS = [
  "خبره برمجه كود مبرمج صعب سهل مبتدئ technical experience code coding programming developer easy hard beginner",
  "مجاني مجانا ببلاش تجربه تجريبي اجرب قبل free trial try before",
  "ادفعلكم ادفع اشتراك يتجدد تجديد تحويل تلقائي renew renewal automatic subscription transfer pay you",
  "عملاء عميل زباين زبون يدفع الدفع استلام كاش فيزا بطاقه بوابه انستاباي محفظه customers cash delivery card visa gateway wallet payment payments",
  "شحن توصيل شركه مندوب مناديب بوليصه تتبع الشحنه shipping courier delivery company shipment tracking",
  "دومين نطاق عنوان رابط خاص domain address url link own",
  "لغه عربي انجليزي بالعربي language arabic english",
  "شوبيفاي سله زد ووردبريس انقل نقل انتقال منصه استيراد اكسل منتجاتي shopify wordpress woocommerce move migrate import platform excel csv",
  "فريق موظف موظفين صلاحيات دور ادوار حسابات team staff employee roles permissions accounts",
  "بيانات خصوصيه امان تصدير تنزيل data privacy safe security export download",
  "الغي الغاء استرجاع ارجع فلوسي refund cancel cancellation money back",
  "كلود شات جي بي تي شاتجيبيتي محادثه claude chatgpt gpt chat",
  "تواصل دعم مساعده اكلمكم رقم تليفون ايميل contact support help phone email reach talk human",
];
