import type { Locale } from "@/i18n/LocaleContext";
import {
  BLOG_ENABLED,
  GIFT_CARDS_ENABLED,
  LOYALTY_ENABLED,
  POS_ENABLED,
  PRODUCT_QUESTIONS_ENABLED,
  SIZE_CHARTS_ENABLED,
  VISITORS_ENABLED,
} from "@/lib/features";

/**
 * What the help assistant (HelpChat.tsx) knows: the merchant's common
 * questions, each answered with the steps, a picture of the page with the
 * button to press marked (public/help/<locale>/<shot>.webp), and the page
 * itself. It is written here, not asked of an AI: every answer is one we
 * checked against the screens, and it costs nothing to ask.
 *
 * The API's assistant answers from the same text: after a change here, write
 * it out again with scripts/export-help-guides.mjs.
 *
 * The pictures are of the dashboard as it is; when a screen changes, take its
 * picture again under the same name.
 */

type Text = Record<Locale, string>;

export type HelpTopicId = "products" | "orders" | "store" | "funnels" | "offers" | "shipping" | "customers" | "marketing" | "analytics" | "settings" | "account";

export interface HelpTopic {
  id: HelpTopicId;
  label: Text;
}

export interface HelpQuestion {
  id: string;
  topic: HelpTopicId;
  question: Text;
  /** The steps, in order; the names in «» are the names on the screen. */
  steps: Record<Locale, string[]>;
  /** The page the answer is about, opened by "Open the page". */
  to: string;
  /** Its picture, public/help/<locale>/<shot>.webp. */
  shot: string;
  /** Other ways a merchant asks it, in both languages: what a typed question is matched against. */
  words: string;
  /** Pages (path starts) on which it is offered first, beside `to`'s own. */
  pages?: string[];
  /** False while its page is switched off (lib/features): it is not offered then. */
  when?: boolean;
}

export const HELP_TOPICS: readonly HelpTopic[] = [
  { id: "products", label: { en: "Products", ar: "المنتجات" } },
  { id: "orders", label: { en: "Orders", ar: "الأوردرات" } },
  { id: "store", label: { en: "Store design", ar: "شكل المتجر" } },
  { id: "funnels", label: { en: "Funnels", ar: "مسارات البيع" } },
  { id: "offers", label: { en: "Offers & discounts", ar: "العروض والخصومات" } },
  { id: "shipping", label: { en: "Shipping & payments", ar: "الشحن والدفع" } },
  { id: "customers", label: { en: "Customers", ar: "العملاء" } },
  { id: "marketing", label: { en: "Marketing & WhatsApp", ar: "التسويق والواتساب" } },
  { id: "analytics", label: { en: "Sales & numbers", ar: "المبيعات والأرقام" } },
  { id: "settings", label: { en: "My account & settings", ar: "حسابي والإعدادات" } },
  { id: "account", label: { en: "Team, plan & support", ar: "الفريق والخطة والدعم" } },
];

/** Every answer, those of switched-off pages included (the tests check them all). */
export const ALL_HELP_QUESTIONS: readonly HelpQuestion[] = [
  // --- products ---------------------------------------------------------------
  {
    id: "add-product",
    topic: "products",
    question: { en: "How do I add a new product?", ar: "إزاي أضيف منتج جديد؟" },
    steps: {
      en: [
        "Open «Products» from the menu.",
        "Press «New product».",
        "Write its name, description and price, and add its pictures.",
        "Press «Create product». It shows in your store once its status is active.",
      ],
      ar: [
        "افتح «المنتجات» من القايمة.",
        "دوس «منتج جديد».",
        "اكتب الاسم والوصف والسعر، وارفع صور المنتج.",
        "دوس «إنشاء المنتج». بيظهر في المتجر لما تكون حالته نشط.",
      ],
    },
    to: "/catalog",
    shot: "add-product",
    words: "add product new item create sell اضافة اضيف منتج جديد صنف حاجة ابيع انزل",
  },
  {
    id: "variants",
    topic: "products",
    question: { en: "How do I add sizes or colours to a product?", ar: "إزاي أضيف مقاسات أو ألوان للمنتج؟" },
    steps: {
      en: [
        "Open the product from «Products».",
        "In «Variants», press «Add variant».",
        "Write the size or colour, its price and its stock, and save.",
        "Repeat for each size or colour.",
      ],
      ar: [
        "افتح المنتج من «المنتجات».",
        "في قسم «المتغيرات» دوس «إضافة متغير».",
        "اكتب المقاس أو اللون وسعره ومخزونه، واحفظ.",
        "كرر ده لكل مقاس أو لون.",
      ],
    },
    to: "/catalog",
    shot: "variants",
    words: "variant variants size sizes colour color option options مقاس مقاسات لون الوان الوان متغير متغيرات نوع انواع",
  },
  {
    id: "collections",
    topic: "products",
    question: { en: "How do I group my products into collections?", ar: "إزاي أقسّم منتجاتي لمجموعات؟" },
    steps: {
      en: [
        "From «Store editor», open «Collections».",
        "Press «New collection», name it, and choose its products.",
        "Drag a collection to change its place; the store's menus show them in this order.",
      ],
      ar: [
        "من «محرر المتجر» افتح «المجموعات».",
        "دوس «مجموعة جديدة»، سمّيها واختار منتجاتها.",
        "اسحب المجموعة عشان تغيّر مكانها، والمتجر بيعرضها بنفس الترتيب.",
      ],
    },
    to: "/catalog/collections",
    shot: "collections",
    words: "collection collections category categories group مجموعة مجموعات تصنيف تصنيفات قسم اقسام كاتيجوري",
  },
  {
    id: "import",
    topic: "products",
    question: { en: "How do I add many products at once?", ar: "إزاي أرفع منتجات كتير مرة واحدة؟" },
    steps: {
      en: [
        "Open «Products».",
        "Press «Import / export».",
        "Upload your products file (CSV) and check what will be added before you confirm.",
      ],
      ar: ["افتح «المنتجات».", "دوس «استيراد / تصدير».", "ارفع ملف المنتجات (CSV)، وراجع اللي هيتضاف قبل ما تأكد."],
    },
    to: "/catalog",
    shot: "add-product",
    words: "import export csv excel sheet bulk many upload استيراد تصدير اكسل شيت ملف كتير مرة واحدة رفع",
  },
  // --- orders -----------------------------------------------------------------
  {
    id: "confirm-order",
    topic: "orders",
    question: { en: "How do I confirm orders?", ar: "إزاي أأكد الأوردرات؟" },
    steps: {
      en: [
        "Open «Orders», then «Confirmation queue».",
        "The new orders waiting for a call are there.",
        "Call the customer, then confirm the order or cancel it.",
      ],
      ar: ["افتح «الطلبات» وبعدين «قائمة التأكيد».", "هتلاقي الأوردرات الجديدة اللي مستنية مكالمة.", "كلّم العميل، وبعدين أكّد الأوردر أو ألغيه."],
    },
    to: "/confirmation-queue",
    shot: "confirm-order",
    words: "confirm confirmation call queue verify تاكيد اكد قائمة التاكيد اتصل كلم العميل",
  },
  {
    id: "orders",
    topic: "orders",
    question: { en: "Where do I find and follow my orders?", ar: "فين ألاقي الأوردرات وأتابعها؟" },
    steps: {
      en: [
        "Open «Orders» from the menu: every order is there, the newest first.",
        "Use the tabs and «Filters» to see one status.",
        "Open an order to see its customer and products, ship it or print its invoice.",
      ],
      ar: [
        "افتح «الطلبات» من القايمة: كل الأوردرات هناك، الأحدث الأول.",
        "استخدم التابات و«الفلاتر» عشان تشوف حالة واحدة.",
        "افتح الأوردر تشوف العميل والمنتجات، وتشحنه أو تطبع الفاتورة.",
      ],
    },
    to: "/orders",
    shot: "orders",
    words: "orders order list ship shipping invoice print track status اوردر اوردرات طلب طلبات اشحن شحن فاتورة اطبع حالة متابعة",
  },
  {
    id: "new-order",
    topic: "orders",
    question: { en: "How do I make an order for a customer who called me?", ar: "إزاي أعمل أوردر بنفسي لعميل كلّمني؟" },
    steps: {
      en: [
        "Open «Orders» and press «New order».",
        "Write the customer's phone, name and address.",
        "Add the products, then press «Create order».",
      ],
      ar: ["افتح «الطلبات» ودوس «طلب جديد».", "اكتب موبايل العميل واسمه وعنوانه.", "ضيف المنتجات، ودوس «إنشاء الأوردر»."],
    },
    to: "/orders/new",
    shot: "new-order",
    words: "new order manual phone whatsapp create by hand اوردر يدوي جديد بنفسي واتساب تليفون مكالمة",
  },
  {
    id: "returns",
    topic: "orders",
    question: { en: "How do I handle returns?", ar: "إزاي أتعامل مع المرتجعات؟" },
    steps: {
      en: [
        "Open «Orders», then «Returns».",
        "A customer's request waits in «Requested»: approve it or reject it.",
        "When the product comes back, mark it «Received».",
      ],
      ar: [
        "افتح «الطلبات» وبعدين «المرتجعات».",
        "طلب العميل بيبقى في «مطلوبة»: اقبله أو ارفضه.",
        "لما المنتج يرجعلك، علّمه «مستلمة».",
      ],
    },
    to: "/returns",
    shot: "returns",
    words: "return returns refund exchange مرتجع مرتجعات استرجاع استبدال رجوع رجع",
  },
  {
    id: "lost-orders",
    topic: "orders",
    question: { en: "What are lost orders?", ar: "إيه هي الطلبات المفقودة؟" },
    steps: {
      en: [
        "They are customers who started an order and did not finish it.",
        "Open «Orders», then «Lost orders», to see who they are.",
        "Call or message them: many finish the order when you reach out.",
      ],
      ar: [
        "دول عملاء بدأوا الأوردر وماكملوهوش.",
        "افتح «الطلبات» وبعدين «الطلبات المفقودة» تشوفهم.",
        "كلمهم أو ابعتلهم: كتير منهم بيكمل الأوردر لما تتواصل معاه.",
      ],
    },
    to: "/abandoned-carts",
    shot: "abandoned",
    words: "lost abandoned cart carts checkout left مفقود مفقودة متروكة سلة سلات ماكملش مكملش",
  },
  // --- store ------------------------------------------------------------------
  {
    id: "edit-store",
    topic: "store",
    question: { en: "How do I change how my store looks?", ar: "إزاي أعدّل شكل المتجر؟" },
    steps: {
      en: [
        "Open «Store editor» and press «Edit the store».",
        "Press any section on the page to change its words, pictures and colours.",
        "Press «Publish» at the top when you are done.",
      ],
      ar: [
        "افتح «محرر المتجر» ودوس «تعديل المتجر».",
        "دوس على أي قسم في الصفحة عشان تغيّر الكلام والصور والألوان.",
        "دوس «نشر» فوق لما تخلّص.",
      ],
    },
    to: "/website",
    shot: "edit-store",
    words: "design edit store theme look editor change homepage شكل تصميم عدل اعدل المتجر محرر الصفحة الرئيسية ثيم",
  },
  {
    id: "add-section",
    topic: "store",
    question: { en: "How do I add a new section to a page?", ar: "إزاي أضيف قسم جديد في الصفحة؟" },
    steps: {
      en: [
        "In the store editor, press «Add section» under the list of sections.",
        "Choose a section (banner, products, reviews, HTML code…).",
        "Change it as you like, then press «Publish».",
      ],
      ar: [
        "في محرر المتجر، دوس «إضافة قسم» تحت قايمة الأقسام.",
        "اختار القسم اللي عايزه (بانر، منتجات، آراء العملاء، كود HTML…).",
        "عدّله زي ما تحب، وبعدين دوس «نشر».",
      ],
    },
    to: "/website",
    shot: "editor",
    words: "section sections add block banner slider html قسم اقسام اضافة بلوك بانر سلايدر كود",
    pages: ["/website"],
  },
  {
    id: "publish",
    topic: "store",
    question: { en: "I changed my store but customers don't see it?", ar: "عدّلت المتجر والعملاء مش شايفين التعديل؟" },
    steps: {
      en: [
        "Your changes are kept as a draft while you edit, so nothing half-done reaches customers.",
        "Press «Publish» at the top of the store editor: customers see them at once.",
      ],
      ar: [
        "تعديلاتك بتتحفظ كمسودة وأنت شغال، عشان مفيش حاجة نصها خلصان توصل للعملاء.",
        "دوس «نشر» فوق في محرر المتجر، والعملاء هيشوفوها على طول.",
      ],
    },
    to: "/website",
    shot: "publish",
    words: "publish draft live not showing save changes visible نشر انشر مسودة مش ظاهر مش شايفين التعديل ظهور حفظ",
    pages: ["/website"],
  },
  {
    id: "add-page",
    topic: "store",
    question: { en: "How do I add a page like About us or a return policy?", ar: "إزاي أضيف صفحة زي «من نحن» أو «سياسة الاسترجاع»؟" },
    steps: {
      en: [
        "Open «Store editor».",
        "Press «Add a page» above the list of pages.",
        "Choose the page, write it, then press «Publish».",
        "«Show in menus» puts its link in the store's menu.",
      ],
      ar: [
        "افتح «محرر المتجر».",
        "دوس «إضافة صفحة» فوق قايمة الصفحات.",
        "اختار الصفحة واكتبها، وبعدين دوس «نشر».",
        "من «ظهورها في القوائم» تحط رابطها في قايمة المتجر.",
      ],
    },
    to: "/website",
    shot: "add-page",
    words: "page pages about policy contact faq privacy terms صفحة صفحات من نحن سياسة الاسترجاع الخصوصية تواصل اسئلة شائعة",
  },
  {
    id: "logo",
    topic: "store",
    question: { en: "How do I change my logo and colours?", ar: "إزاي أغيّر اللوجو والألوان؟" },
    steps: {
      en: [
        "Open «Settings», then «Store identity».",
        "Press «Upload logo» and choose your logo.",
        "Pick your store's colours, then press «Save».",
      ],
      ar: ["افتح «الإعدادات» وبعدين «هوية المتجر».", "دوس «رفع الشعار» واختار اللوجو بتاعك.", "اختار ألوان المتجر، ودوس «حفظ»."],
    },
    to: "/settings?tab=identity",
    shot: "identity",
    words: "logo colour color colors brand identity name icon لوجو شعار الوان لون هوية اسم المتجر براند",
  },
  {
    id: "seo",
    topic: "store",
    question: { en: "How does my store show up on Google?", ar: "إزاي متجري يظهر في جوجل؟" },
    steps: {
      en: [
        "Open «Store settings», then «SEO».",
        "Write your store's title and a short description of what you sell.",
        "Press «Save changes». The preview shows how it looks in a search.",
      ],
      ar: [
        "افتح «إعدادات المتجر» وبعدين «SEO».",
        "اكتب عنوان المتجر ووصف قصير للي بتبيعه.",
        "دوس «حفظ التغييرات». المعاينة بتوريك شكله في نتيجة البحث.",
      ],
    },
    to: "/store-settings/seo",
    shot: "seo",
    words: "seo google search engine search console جوجل بحث ظهور سيو محركات البحث",
  },
  // --- funnels ----------------------------------------------------------------
  {
    id: "funnels",
    topic: "funnels",
    question: { en: "What is a funnel and how do I make one?", ar: "يعني إيه مسار بيع (فانل) وإزاي أعمله؟" },
    steps: {
      en: [
        "A funnel is a sales page for one product that takes the customer straight to ordering, good for ads.",
        "Open «Funnels» and press «New funnel».",
        "Choose a template, change its words and pictures, then publish it and use its link in your ad.",
      ],
      ar: [
        "مسار البيع صفحة بيع لمنتج واحد بتوصّل العميل للأوردر على طول، وتنفع للإعلانات.",
        "افتح «مسارات البيع» ودوس «مسار بيع جديد».",
        "اختار قالب، وغيّر الكلام والصور، وانشره وحط رابطه في الإعلان.",
      ],
    },
    to: "/funnels",
    shot: "funnels",
    words: "funnel funnels landing page sales page ad ads فانل فانلز مسار مسارات البيع صفحة هبوط لاندينج اعلان",
  },
  // --- offers -----------------------------------------------------------------
  {
    id: "discount",
    topic: "offers",
    question: { en: "How do I make a discount code?", ar: "إزاي أعمل كود خصم؟" },
    steps: {
      en: [
        "Open «Offers & discounts», then «Discount codes».",
        "Press «New code».",
        "Write the code and its discount, choose when it works, and save.",
      ],
      ar: ["افتح «العروض والخصومات» وبعدين «رموز الخصم».", "دوس «كود جديد».", "اكتب الكود وقيمة الخصم، وحدد إمتى يشتغل، واحفظ."],
    },
    to: "/discounts",
    shot: "discounts",
    words: "discount code coupon promo sale percent كود خصم كوبون برومو تخفيض نسبة",
  },
  {
    id: "bundles",
    topic: "offers",
    question: { en: "How do I sell several products together as a bundle?", ar: "إزاي أعمل عرض باقة من كذا منتج؟" },
    steps: {
      en: ["Open «Offers & discounts», then «Bundles».", "Press «New bundle».", "Choose its products and its price, and save."],
      ar: ["افتح «العروض والخصومات» وبعدين «الباقات».", "دوس «باقة جديدة».", "اختار منتجاتها وسعرها، واحفظ."],
    },
    to: "/offers/bundles",
    shot: "bundles",
    words: "bundle bundles pack set together buy 2 باقة باقات عرض مجموعة اشتري 2 مع بعض",
  },
  {
    id: "offers",
    topic: "offers",
    question: { en: "Which offers can raise my sales?", ar: "إيه العروض اللي ممكن تزوّد مبيعاتي؟" },
    steps: {
      en: [
        "Open «Offers & discounts».",
        "The offers are grouped by what they do: raise the order's value, give a reason to buy now, and bring customers.",
        "Open one to see what it does, then turn it on.",
      ],
      ar: [
        "افتح «العروض والخصومات».",
        "العروض متقسمة حسب اللي بتعمله: تزوّد قيمة الأوردر، وتشجّع العميل يشتري دلوقتي، وتجيبلك عملاء.",
        "افتح أي عرض تشوف بيعمل إيه، وشغّله.",
      ],
    },
    to: "/offers",
    shot: "offers",
    words: "offers upsell cross sell order bump increase sales popup عروض عرض زود المبيعات ابسيل بوب اب",
  },
  // --- shipping and payments --------------------------------------------------
  {
    id: "shipping",
    topic: "shipping",
    question: { en: "How do I set the shipping price for each governorate?", ar: "إزاي أحدد سعر الشحن لكل محافظة؟" },
    steps: {
      en: [
        "Open «Shipping & Tax», then «Shipping prices».",
        "Write a default price, and from what amount shipping is free.",
        "Change the price of any governorate, then press «Save shipping prices».",
      ],
      ar: [
        "افتح «الشحن والضرائب» وبعدين «أسعار الشحن».",
        "اكتب سعر الشحن الافتراضي، والشحن مجاني ابتداءً من كام.",
        "غيّر سعر أي محافظة، ودوس «حفظ أسعار الشحن».",
      ],
    },
    to: "/shipping",
    shot: "shipping",
    words: "shipping delivery price governorate city zone free courier شحن توصيل سعر محافظة محافظات مدينة منطقة مجاني مندوب",
  },
  {
    id: "payments",
    topic: "shipping",
    question: { en: "How do I get paid by InstaPay or a wallet?", ar: "إزاي أستقبل فلوس بإنستاباي أو محفظة؟" },
    steps: {
      en: [
        "Open «Payments».",
        "Press «Add a method» and choose InstaPay or the wallet.",
        "Write your number: customers see it at checkout. Cash on delivery stays on.",
      ],
      ar: [
        "افتح «المدفوعات».",
        "دوس «إضافة طريقة» واختار إنستاباي أو المحفظة.",
        "اكتب رقمك، والعميل هيشوفه وهو بيطلب. الدفع عند الاستلام بيفضل شغال.",
      ],
    },
    to: "/payments",
    shot: "payments",
    words: "payment payments instapay wallet vodafone cash online pay card cod دفع مدفوعات انستاباي محفظة فودافون كاش اونلاين فيزا كارت الدفع عند الاستلام",
  },
  // --- customers --------------------------------------------------------------
  {
    id: "customers",
    topic: "customers",
    question: { en: "Where are my customers' details?", ar: "فين بيانات العملاء؟" },
    steps: {
      en: [
        "Open «Customers»: everyone who ordered or left their number is there.",
        "Open a customer to see their orders.",
        "«Export CSV» downloads the list.",
      ],
      ar: [
        "افتح «العملاء»: كل اللي طلب أو ساب رقمه موجود.",
        "افتح أي عميل تشوف أوردراته.",
        "«تصدير CSV» بينزّلك القايمة.",
      ],
    },
    to: "/customers",
    shot: "customers",
    words: "customers customer contacts clients phone numbers export list عملاء عميل جهات اتصال ارقام تصدير قايمة كلاينت",
  },
  // --- analytics --------------------------------------------------------------
  {
    id: "analytics",
    topic: "analytics",
    question: { en: "Where do I see my sales and profit?", ar: "أشوف مبيعاتي وأرباحي فين؟" },
    steps: {
      en: [
        "Open «Analytics».",
        "Choose the period at the top: the sales, the orders and the visits are for that period.",
        "«Profit» shows what is left after costs and ad spend.",
      ],
      ar: [
        "افتح «التحليلات».",
        "اختار الفترة من فوق: المبيعات والأوردرات والزيارات بتبقى للفترة دي.",
        "«الأرباح» بتوريك اللي فاضل بعد التكاليف ومصاريف الإعلانات.",
      ],
    },
    to: "/analytics",
    shot: "analytics",
    words: "sales analytics report reports numbers profit revenue visits مبيعات تحليلات تقارير تقرير ارقام ارباح ربح ايرادات زيارات",
  },
  // --- account ----------------------------------------------------------------
  {
    id: "members",
    topic: "account",
    question: { en: "How do I add someone from my team?", ar: "إزاي أضيف حد من فريقي يساعدني؟" },
    steps: {
      en: [
        "Open «Settings», then «Team».",
        "Press «Invite member» and write their email.",
        "Choose what they can do; they get an invite to join.",
      ],
      ar: ["افتح «الإعدادات» وبعدين «الفريق».", "دوس «دعوة عضو» واكتب إيميله.", "اختار صلاحياته، وهيوصله دعوة ينضم."],
    },
    to: "/settings?tab=members",
    shot: "members",
    words: "team member members invite staff employee access permission فريق عضو اعضاء دعوة موظف صلاحيات صلاحية شريك",
  },
  {
    id: "plan",
    topic: "account",
    question: { en: "What is my plan and where are my invoices?", ar: "خطتي إيه وفين فواتيري؟" },
    steps: {
      en: ["Open «My Plan».", "«Plans» shows your plan and the others.", "«Usage» shows what you used, and «Invoices» what you paid."],
      ar: ["افتح «خطتي».", "«الخطط» بتوريك خطتك والخطط التانية.", "«الاستخدام» فيه اللي استخدمته، و«الفواتير» فيها اللي دفعته."],
    },
    to: "/subscription",
    shot: "subscription",
    words: "plan subscription billing invoice invoices pay upgrade price خطة خطتي باقة اشتراك فاتورة فواتير دفع ترقية سعر",
  },
  {
    id: "support",
    topic: "account",
    question: { en: "I want to talk to support", ar: "عايز أكلّم الدعم" },
    steps: {
      en: ["Open «Contact support».", "Press «New ticket» and write your problem.", "The Zimos team replies in the ticket."],
      ar: ["افتح «تواصل مع الدعم».", "دوس «تذكرة جديدة» واكتب مشكلتك.", "فريق زيموس هيرد عليك جوه التذكرة."],
    },
    to: "/support",
    shot: "support",
    words: "support help contact ticket problem issue team human دعم مساعدة تواصل تذكرة مشكلة كلم حد",
  },
  // --- more about products ----------------------------------------------------
  {
    id: "product-page",
    topic: "products",
    question: { en: "What can I change on a product's page?", ar: "إيه اللي أقدر أعدّله في صفحة المنتج؟" },
    steps: {
      en: [
        "Open «Products» and press the product.",
        "«Basics» holds its name, description, status and price; press «Save basics» after a change.",
        "Below are «Images», «Video», «Variants», «Offers» and «Custom fields», each saved on its own.",
      ],
      ar: [
        "افتح «المنتجات» ودوس على المنتج.",
        "«البيانات الأساسية» فيها الاسم والوصف والحالة والسعر، ودوس «حفظ البيانات الأساسية» بعد أي تعديل.",
        "تحتها «الصور» و«الفيديو» و«المتغيرات» و«العروض» و«حقول مخصصة»، وكل جزء بيتحفظ لوحده.",
      ],
    },
    to: "/catalog",
    shot: "edit-product",
    words: "edit product price description status hide draft active change تعديل عدل منتج سعر وصف حالة اخفي مسودة نشط اغير",
  },
  {
    id: "product-video",
    topic: "products",
    question: { en: "How do I add a video to a product?", ar: "إزاي أضيف فيديو للمنتج؟" },
    steps: {
      en: ["Open the product from «Products».", "In «Video», press «Upload a video», or paste a video link (YouTube, TikTok…).", "It shows beside the product's pictures in the store."],
      ar: ["افتح المنتج من «المنتجات».", "في قسم «الفيديو» دوس «ارفع فيديو»، أو الصق رابط الفيديو (يوتيوب، تيك توك…).", "هيظهر جنب صور المنتج في المتجر."],
    },
    to: "/catalog",
    shot: "edit-product",
    words: "video youtube tiktok reel clip فيديو يوتيوب تيك توك ريل مقطع",
  },
  {
    id: "reviews",
    topic: "products",
    question: { en: "How do I show my customers' reviews?", ar: "إزاي أعرض تقييمات العملاء؟" },
    steps: {
      en: [
        "Open «Products», then «Reviews».",
        "A new review waits in «Waiting for you»: show it in the store or hide it.",
        "«Add a review from another site» adds one a customer left you elsewhere.",
      ],
      ar: [
        "افتح «المنتجات» وبعدين «التقييمات».",
        "التقييم الجديد بيستنى في «تنتظر موافقتك»: اظهره في المتجر أو اخفيه.",
        "«إضافة تقييم من مصدر خارجي» بتضيف تقييم العميل كتبهولك في مكان تاني.",
      ],
    },
    to: "/reviews",
    shot: "reviews",
    words: "review reviews rating stars feedback opinion تقييم تقييمات اراء رأي نجوم ريفيو ريفيوهات",
  },
  {
    id: "product-questions",
    topic: "products",
    question: { en: "How do I answer customers' questions on a product?", ar: "إزاي أرد على أسئلة العملاء على المنتج؟" },
    steps: {
      en: ["Open «Products», then «Questions».", "A new question waits in «Waiting for an answer».", "Write your answer: it shows under the product in «Published»."],
      ar: ["افتح «المنتجات» وبعدين «الأسئلة».", "السؤال الجديد بيستنى في «بانتظار الرد».", "اكتب ردك، وهيظهر تحت المنتج في «منشورة»."],
    },
    to: "/questions",
    shot: "product-questions",
    words: "question questions ask answer reply faq سؤال اسئلة استفسار رد ارد",
    when: PRODUCT_QUESTIONS_ENABLED,
  },
  {
    id: "size-charts",
    topic: "products",
    question: { en: "How do I add a size chart?", ar: "إزاي أضيف جدول مقاسات؟" },
    steps: {
      en: ["Open «Products», then «Size charts».", "Press «New size chart» and write the sizes and their measures.", "Choose the products it shows on, and save."],
      ar: ["افتح «المنتجات» وبعدين «جداول المقاسات».", "دوس «جدول مقاسات جديد» واكتب المقاسات ومقاييسها.", "اختار المنتجات اللي يظهر عليها، واحفظ."],
    },
    to: "/size-charts",
    shot: "size-charts",
    words: "size chart guide measure measurements table جدول مقاسات مقاس دليل قياس قياسات",
    when: SIZE_CHARTS_ENABLED,
  },
  {
    id: "media",
    topic: "products",
    question: { en: "Where are all the pictures I uploaded?", ar: "فين كل الصور اللي رفعتها؟" },
    steps: {
      en: ["Open «Products», then «Media library».", "Every picture of the store is there; «Upload images» adds more.", "«Copy image link» gives its link, to use anywhere."],
      ar: ["افتح «المنتجات» وبعدين «مكتبة الصور».", "كل صور المتجر هناك، و«ارفع صور» بتضيف غيرها.", "«انسخ لينك الصورة» بيديك رابطها تستخدمه في أي مكان."],
    },
    to: "/media",
    shot: "media",
    words: "media library images pictures photos gallery upload مكتبة صور صوره الصور ارفع جاليري لينك",
  },
  {
    id: "digital",
    topic: "products",
    question: { en: "How do I sell a file, like an e-book or a template?", ar: "إزاي أبيع ملف، زي كتاب إلكتروني أو تمبلت؟" },
    steps: {
      en: [
        "Open «Products», then «Digital products».",
        "Press «New product», and add its file from «File library».",
        "«Delivery» sets how the customer gets it once they pay.",
      ],
      ar: [
        "افتح «المنتجات» وبعدين «المنتجات الرقمية».",
        "دوس «منتج جديد»، وضيف الملف بتاعه من «مكتبة الملفات».",
        "«التسليم» بيحدد العميل هيستلمه إزاي بعد ما يدفع.",
      ],
    },
    to: "/digital",
    shot: "digital",
    words: "digital file ebook pdf download template رقمي رقمية ملف كتاب الكتروني تحميل تمبلت",
  },
  {
    id: "courses",
    topic: "products",
    question: { en: "How do I sell a course?", ar: "إزاي أبيع كورس؟" },
    steps: {
      en: ["Open «Products», then «Courses».", "Press «New course», and add its lessons.", "Customers who buy it open its lessons from their account."],
      ar: ["افتح «المنتجات» وبعدين «الكورسات».", "دوس «كورس جديد»، وضيف دروسه.", "العميل اللي يشتريه بيفتح الدروس من حسابه."],
    },
    to: "/courses",
    shot: "courses",
    words: "course courses lesson lessons class teach online كورس كورسات دورة درس دروس تعليم شرح",
  },
  {
    id: "shoppable",
    topic: "products",
    question: { en: "What are shoppable images?", ar: "يعني إيه صور تفاعلية؟" },
    steps: {
      en: [
        "A picture with your products marked on it: the customer taps one and goes to it.",
        "Open «Products», then «Shoppable images», and press «New image».",
        "Upload the picture, put your products on it, then add it to a page in the store editor.",
      ],
      ar: [
        "صورة عليها منتجاتك متعلّم مكانها: العميل يدوس على المنتج يروحله.",
        "افتح «المنتجات» وبعدين «الصور التفاعلية»، ودوس «صورة جديدة».",
        "ارفع الصورة وحط منتجاتك عليها، وبعدين ضيفها في صفحة من محرر المتجر.",
      ],
    },
    to: "/shoppable-images",
    shot: "shoppable",
    words: "shoppable image tag products lookbook shop the look صورة تفاعلية تفاعليه علم المنتجات لوك",
  },
  // --- more about orders ------------------------------------------------------
  {
    id: "orders-board",
    topic: "orders",
    question: { en: "Can I see my orders as a board by status?", ar: "أقدر أشوف الأوردرات كلوحة حسب الحالة؟" },
    steps: {
      en: ["Open «Orders» and press «Tools».", "Press «Board»: every status is a column, with its orders under it.", "«Refresh» brings the newest orders."],
      ar: ["افتح «الطلبات» ودوس «أدوات».", "دوس «اللوحة»: كل حالة عمود، وتحتها الأوردرات بتاعتها.", "«تحديث» بيجيب أحدث الأوردرات."],
    },
    to: "/orders/board",
    shot: "orders-board",
    words: "board kanban columns status view لوحة اعمدة كانبان حالات عرض",
    pages: ["/orders"],
  },
  {
    id: "fraud",
    topic: "orders",
    question: { en: "How do I stop fake orders?", ar: "إزاي أوقف الأوردرات الوهمية؟" },
    steps: {
      en: [
        "Open «Orders», then «Fraud protection».",
        "In «Rules», turn on the checks you want, such as orders from a phone that never takes delivery.",
        "Orders that fail them wait in «Flagged»; block a phone or an address in «Blocked».",
      ],
      ar: [
        "افتح «الطلبات» وبعدين «الحماية من الاحتيال».",
        "من «القواعد» شغّل الفحص اللي عايزه، زي الأوردرات من رقم مبيستلمش.",
        "الأوردرات اللي بتقع فيه بتستنى في «المشتبه بها»، وتقدر تحظر رقم أو عنوان من «المحظورون».",
      ],
    },
    to: "/fraud",
    shot: "fraud",
    words: "fraud fake spam block blocked scam phone ban وهمي وهمية فيك احتيال نصب حظر احظر بلوك رقم مزعج",
  },
  {
    id: "settlements",
    topic: "orders",
    question: { en: "How do I follow the cash the couriers collected?", ar: "إزاي أتابع فلوس الشحن اللي مع شركات الشحن؟" },
    steps: {
      en: [
        "Open «Orders», then «COD settlements».",
        "«With couriers» shows the cash each courier collected and still owes you.",
        "When a courier pays you, press «Record a transfer».",
      ],
      ar: [
        "افتح «الطلبات» وبعدين «تحصيل الشحن».",
        "«لدى شركات الشحن» بيوريك الفلوس اللي كل شركة حصّلتها ولسه ماحولتهاش.",
        "لما الشركة تحوّلك، دوس «تسجيل تحويل».",
      ],
    },
    to: "/settlements",
    shot: "settlements",
    words: "cod cash settlement settlements courier collected transfer money bosta aramex تحصيل تسوية تسويات فلوس شركة الشحن حولت تحويل كاش بوسطة",
  },
  {
    id: "pos",
    topic: "orders",
    question: { en: "How do I record a sale in my shop?", ar: "إزاي أسجل بيعة في المحل؟" },
    steps: {
      en: [
        "Open «Orders», then «Point of sale».",
        "Search for the product by name, code or barcode, and add it.",
        "Write the customer's phone if you like, choose «Cash» or «Card», and press «Pay».",
      ],
      ar: [
        "افتح «الطلبات» وبعدين «نقطة البيع».",
        "دوّر على المنتج بالاسم أو الكود أو الباركود، وضيفه.",
        "اكتب موبايل العميل لو حابب، واختار «نقدًا» أو «بطاقة»، ودوس «الدفع».",
      ],
    },
    to: "/pos",
    shot: "pos",
    words: "pos point of sale shop till cashier barcode in store offline محل كاشير نقطة البيع باركود فرع بيع",
    when: POS_ENABLED,
  },
  // --- more about the store ---------------------------------------------------
  {
    id: "social-whatsapp",
    topic: "store",
    question: { en: "How do I add my social links and a WhatsApp button?", ar: "إزاي أضيف لينكات السوشيال وزرار واتساب في المتجر؟" },
    steps: {
      en: [
        "Open «Store settings», then «General».",
        "In «Social links», write your page links: they show at the bottom of the store.",
        "In «Floating WhatsApp button», turn on «Show the button» and write your number, then save.",
      ],
      ar: [
        "افتح «إعدادات المتجر» وبعدين «عام».",
        "في «روابط التواصل» اكتب لينكات صفحاتك، وهتظهر تحت في المتجر.",
        "في «زر واتساب العائم» شغّل «إظهار الزر» واكتب رقمك، واحفظ.",
      ],
    },
    to: "/store-settings/general",
    shot: "store-general",
    words: "social facebook instagram tiktok links whatsapp button chat footer سوشيال فيسبوك انستجرام تيك توك لينكات روابط واتساب زرار زر شات",
  },
  {
    id: "favicon",
    topic: "store",
    question: { en: "How do I change the icon on my store's browser tab?", ar: "إزاي أغيّر الأيقونة اللي بتظهر في تاب المتجر؟" },
    steps: {
      en: ["Open «Store settings», then «General».", "In «Store identity», press «Upload icon», or «Choose from library».", "Press «Save changes»."],
      ar: ["افتح «إعدادات المتجر» وبعدين «عام».", "في «هوية المتجر» دوس «رفع أيقونة»، أو «اختيار من المكتبة».", "دوس «حفظ التغييرات»."],
    },
    to: "/store-settings/general",
    shot: "store-general",
    words: "favicon icon tab browser ايقونة ايقونه فافيكون تاب المتصفح",
  },
  {
    id: "cart",
    topic: "store",
    question: { en: "How do I change how the cart opens in my store?", ar: "إزاي أغيّر طريقة فتح السلة في المتجر؟" },
    steps: {
      en: ["Open «Store settings», then «Cart behavior».", "Choose «When the cart opens» and «How it appears».", "«Play again» shows it, then press «Save changes»."],
      ar: ["افتح «إعدادات المتجر» وبعدين «سلوك السلة».", "اختار «متى تفتح السلة» و«طريقة الظهور».", "«إعادة التشغيل» بتوريهولك، وبعدين دوس «حفظ التغييرات»."],
    },
    to: "/store-settings/cart",
    shot: "store-cart",
    words: "cart drawer basket add to cart popup open سلة السلة عربة الشراء اضف للسلة تفتح",
  },
  {
    id: "customer-accounts",
    topic: "store",
    question: { en: "Can customers make an account in my store?", ar: "العملاء يقدروا يعملوا حساب في متجري؟" },
    steps: {
      en: ["Open «Store settings», then «Customer accounts».", "Choose «How customers sign in».", "Signed-in customers see their orders without asking you."],
      ar: ["افتح «إعدادات المتجر» وبعدين «حسابات العملاء».", "اختار «طريقة تسجيل دخول العميل».", "العميل اللي يسجل دخول بيشوف أوردراته من غير ما يسألك."],
    },
    to: "/store-settings/customer-accounts",
    shot: "customer-accounts",
    words: "customer account accounts login sign in register حساب حسابات تسجيل دخول العميل ريجستر",
  },
  {
    id: "fonts",
    topic: "store",
    question: { en: "How do I change my store's font?", ar: "إزاي أغيّر خط المتجر؟" },
    steps: {
      en: ["Open «Settings», then «Store fonts».", "Choose a font for each language.", "Press «Save fonts»."],
      ar: ["افتح «الإعدادات» وبعدين «خطوط المتجر».", "اختار خط لكل لغة.", "دوس «حفظ الخطوط»."],
    },
    to: "/settings?tab=fonts",
    shot: "fonts",
    words: "font fonts typeface text writing خط خطوط الكتابة فونت",
  },
  {
    id: "blog",
    topic: "store",
    question: { en: "How do I write articles on my store?", ar: "إزاي أكتب مقالات في متجري؟" },
    steps: {
      en: ["Open «Store editor», then «Blog».", "Press «New post», write it and add a picture.", "Publish it: it shows in your store's blog."],
      ar: ["افتح «محرر المتجر» وبعدين «المدونة».", "دوس «مقال جديد»، واكتبه وحط صورة.", "انشره، وهيظهر في مدونة المتجر."],
    },
    to: "/blog",
    shot: "blog",
    words: "blog post posts article articles write مدونة بلوج مقال مقالات بوست اكتب",
    when: BLOG_ENABLED,
  },
  // --- marketing --------------------------------------------------------------
  {
    id: "pixels",
    topic: "marketing",
    question: { en: "How do I connect the Facebook or TikTok pixel?", ar: "إزاي أربط بيكسل فيسبوك أو تيك توك؟" },
    steps: {
      en: [
        "Open «Marketing».",
        "In «Tracking tools», press «Connect Meta (Facebook & Instagram)», «Connect TikTok», or the one you advertise on.",
        "Paste the pixel's ID from the ads account, and save: visits and orders reach your ads.",
      ],
      ar: [
        "افتح «التسويق».",
        "في «أدوات التتبع» دوس «ربط Meta (Facebook & Instagram)» أو «ربط TikTok» أو المنصة اللي بتعلن عليها.",
        "الصق رقم البيكسل من حساب الإعلانات واحفظ، والزيارات والأوردرات هتوصل لإعلاناتك.",
      ],
    },
    to: "/marketing",
    shot: "marketing",
    words: "pixel facebook meta tiktok snapchat google analytics gtm tag tracking conversion api بيكسل بكسل فيسبوك ميتا تيك توك سناب جوجل تتبع ربط",
  },
  {
    id: "tracked-link",
    topic: "marketing",
    question: { en: "How do I know which ad brought each order?", ar: "إزاي أعرف أنهي إعلان جاب الأوردر؟" },
    steps: {
      en: [
        "Open «Marketing», and in «Tracked link for an ad» choose where you advertise.",
        "Write the campaign's name, choose the store page, and press «Copy link»; use that link in the ad.",
        "Then «Analytics» → «Sales sources» shows the visits and sales each one brought.",
      ],
      ar: [
        "افتح «التسويق»، وفي «لينك متتبع لإعلان» اختار بتعلن فين.",
        "اكتب اسم الحملة، واختار صفحة المتجر، ودوس «انسخ اللينك»، واستخدم اللينك ده في الإعلان.",
        "بعدها «التحليلات» ← «مصادر المبيعات» بتوريك الزيارات والمبيعات اللي جابها كل إعلان.",
      ],
    },
    to: "/marketing",
    shot: "marketing",
    words: "utm link campaign which ad source track tracked لينك متتبع حملة انهي اعلان مصدر جاب منين",
  },
  {
    id: "automations",
    topic: "marketing",
    question: { en: "How do I send WhatsApp messages automatically?", ar: "إزاي أبعت رسايل واتساب أوتوماتيك؟" },
    steps: {
      en: [
        "Open «Marketing», then «Automations», and press «Connect WhatsApp» once.",
        "In «Ready-made automations» choose one, like «Order confirmation on WhatsApp» or «Order shipped».",
        "Press «Switch on»: it sends by itself each time.",
      ],
      ar: [
        "افتح «التسويق» وبعدين «الأتمتة»، ودوس «ربط واتساب» أول مرة.",
        "من «أتمتة جاهزة» اختار اللي عايزه، زي «تأكيد الطلب عبر واتساب» أو «تم شحن الطلب».",
        "دوس «تفعيل»، وهتتبعت لوحدها كل مرة.",
      ],
    },
    to: "/automations",
    shot: "automations",
    words: "automation automations automatic whatsapp message send flow abandoned shipped confirm اتمتة اوتوماتيك تلقائي رسايل رسالة واتساب ابعت فلو",
  },
  {
    id: "whatsapp-message",
    topic: "marketing",
    question: { en: "How do I change the WhatsApp order confirmation message?", ar: "إزاي أغيّر نص رسالة تأكيد الأوردر على واتساب؟" },
    steps: {
      en: [
        "Open «Settings», then «WhatsApp message».",
        "Write your message; press «Customer name», «Order number» or «Total» to put them in it.",
        "Press «Save message».",
      ],
      ar: [
        "افتح «الإعدادات» وبعدين «رسالة واتساب».",
        "اكتب رسالتك، ودوس «اسم العميل» أو «رقم الطلب» أو «الإجمالي» عشان تتحط فيها.",
        "دوس «حفظ الرسالة».",
      ],
    },
    to: "/settings?tab=whatsapp-message",
    shot: "whatsapp-message",
    words: "whatsapp message text template confirmation wording نص رسالة واتساب تاكيد تمبلت الكلام",
  },
  {
    id: "inbox",
    topic: "marketing",
    question: { en: "Where do I read my customers' WhatsApp messages?", ar: "فين أقرا رسايل العملاء على واتساب؟" },
    steps: {
      en: ["Open «Customers», then «Messages».", "The first time, press «Connect WhatsApp».", "Every chat is there, and you reply from it."],
      ar: ["افتح «العملاء» وبعدين «الرسائل».", "أول مرة دوس «اربط واتساب».", "كل المحادثات هناك، وبترد منها."],
    },
    to: "/inbox",
    shot: "inbox",
    words: "inbox messages chat chats whatsapp reply conversation رسائل رسايل شات محادثة محادثات واتساب ارد انبوكس",
  },
  // --- more offers and customers ---------------------------------------------
  {
    id: "gift-cards",
    topic: "offers",
    question: { en: "How do I make a gift card?", ar: "إزاي أعمل بطاقة هدية؟" },
    steps: {
      en: ["Open «Offers & discounts», then «Gift cards».", "Press «Issue gift card» and choose its value.", "«Copy link» gives it to send to the customer."],
      ar: ["افتح «العروض والخصومات» وبعدين «بطاقات الهدايا».", "دوس «إنشاء بطاقة هدية» واختار قيمتها.", "«نسخ الرابط» بيديك لينكها تبعته للعميل."],
    },
    to: "/gift-cards",
    shot: "gift-cards",
    words: "gift card cards voucher present balance بطاقة هدية هدايا جيفت كارت قسيمة رصيد",
    when: GIFT_CARDS_ENABLED,
  },
  {
    id: "loyalty",
    topic: "customers",
    question: { en: "How do I reward customers with points?", ar: "إزاي أكافئ العملاء بنقاط؟" },
    steps: {
      en: [
        "Open «Customers», then «Loyalty & rewards».",
        "In «Earning points» write how many points each 1 EGP gives, and in «Spending points» what a point is worth.",
        "Turn the programme on: customers earn points on each order and spend them on the next.",
      ],
      ar: [
        "افتح «العملاء» وبعدين «الولاء والمكافآت».",
        "في «كسب النقاط» اكتب كل جنيه بكام نقطة، وفي «استخدام النقاط» النقطة بكام.",
        "شغّل البرنامج: العميل بياخد نقاط مع كل أوردر ويستخدمها في اللي بعده.",
      ],
    },
    to: "/loyalty",
    shot: "loyalty",
    words: "loyalty points rewards reward cashback vip ولاء نقاط مكافأة مكافآت كاش باك",
    when: LOYALTY_ENABLED,
  },
  // --- more numbers -----------------------------------------------------------
  {
    id: "realtime",
    topic: "analytics",
    question: { en: "Who is on my store right now?", ar: "مين داخل متجري دلوقتي؟" },
    steps: {
      en: [
        "Open «Analytics», then «Realtime».",
        "The map shows where today's visitors are, and «In the last 10 minutes» who is on the store now.",
        "«Checking out now» and «Latest purchases» show who is buying.",
      ],
      ar: [
        "افتح «التحليلات» وبعدين «مباشر الآن».",
        "الخريطة بتوريك زوار النهارده منين، و«خلال آخر 10 دقائق» مين في المتجر دلوقتي.",
        "«يُتمّون الطلب الآن» و«أحدث المشتريات» بيوروك مين بيشتري.",
      ],
    },
    to: "/analytics/realtime",
    shot: "realtime",
    words: "realtime live now online visitors map right now مباشر لايف دلوقتي الان زوار خريطة داخل",
  },
  {
    id: "visitors",
    topic: "analytics",
    question: { en: "Where do my visitors come from?", ar: "زوار متجري جايين منين؟" },
    steps: {
      en: ["Open «Analytics», then «Visitors».", "Choose the period: «Today», «7 days» or «30 days».", "«Campaigns» and «Governorates» show where they came from."],
      ar: ["افتح «التحليلات» وبعدين «الزوار».", "اختار الفترة: «اليوم» أو «7 أيام» أو «30 يومًا».", "«الحملات» و«المحافظات» بيوروك جايين منين."],
    },
    to: "/analytics/visitors",
    shot: "visitors",
    words: "visitors visits traffic where from governorate campaign زوار زيارات ترافيك جايين منين محافظات",
    when: VISITORS_ENABLED,
  },
  {
    id: "attribution",
    topic: "analytics",
    question: { en: "Which source brings me the most sales?", ar: "أنهي مصدر بيجيبلي مبيعات أكتر؟" },
    steps: {
      en: ["Open «Analytics», then «Sales sources».", "«By Source» shows the visits and sales of each: Facebook, TikTok, Google…", "Choose «Campaign» or «Ad content» to compare your ads."],
      ar: ["افتح «التحليلات» وبعدين «مصادر المبيعات».", "«حسب المصدر» بيوريك زيارات ومبيعات كل واحد: فيسبوك، تيك توك، جوجل…", "اختار «الحملة» أو «محتوى الإعلان» عشان تقارن إعلاناتك."],
    },
    to: "/analytics/attribution",
    shot: "attribution",
    words: "attribution source sources utm campaign best channel roas مصدر مصادر المبيعات حملة احسن قناة",
  },
  {
    id: "profit",
    topic: "analytics",
    question: { en: "How do I see my real profit after costs?", ar: "إزاي أعرف مكسبي الحقيقي بعد التكاليف؟" },
    steps: {
      en: [
        "Open «Analytics», then «Profit».",
        "Add your costs in «Costs» (product cost, packing, salaries…).",
        "The «Profit statement» then shows what is left after costs and ad spend, «By day», «By product» or «By campaign».",
      ],
      ar: [
        "افتح «التحليلات» وبعدين «الأرباح».",
        "ضيف تكاليفك من «التكاليف» (تكلفة المنتج، التغليف، المرتبات…).",
        "«قائمة الأرباح» هتوريك اللي فاضل بعد التكاليف والإعلانات، «حسب اليوم» أو «حسب المنتج» أو «حسب الحملة».",
      ],
    },
    to: "/profit",
    shot: "profit",
    words: "profit net cost costs margin real earn earnings مكسب ربح ارباح صافي تكلفة تكاليف هامش",
  },
  {
    id: "ads",
    topic: "analytics",
    question: { en: "How do I record what I spend on ads?", ar: "إزاي أسجل مصاريف الإعلانات؟" },
    steps: {
      en: ["Open «Analytics», then «Ad spend».", "Press «Add spend» for each campaign, or «Import CSV» from the ads account.", "Profit and «Sales sources» then count it."],
      ar: ["افتح «التحليلات» وبعدين «مصاريف الإعلانات».", "دوس «أضف إنفاقًا» لكل حملة، أو «استيراد CSV» من حساب الإعلانات.", "الأرباح و«مصادر المبيعات» بيحسبوه بعدها."],
    },
    to: "/ads",
    shot: "ads",
    words: "ad spend ads cost budget facebook ads spent مصاريف الاعلانات اعلانات صرف ميزانية دفعت",
  },
  // --- my account and settings ------------------------------------------------
  {
    id: "profile",
    topic: "settings",
    question: { en: "How do I change my name or email?", ar: "إزاي أغيّر اسمي أو إيميلي؟" },
    steps: {
      en: ["Open «Settings», then «Profile».", "Write your name and press «Save name».", "«Change email» changes the email you sign in with."],
      ar: ["افتح «الإعدادات» وبعدين «الملف الشخصي».", "اكتب اسمك ودوس «حفظ الاسم».", "«تغيير البريد الإلكتروني» بيغيّر الإيميل اللي بتدخل بيه."],
    },
    to: "/settings?tab=profile",
    shot: "profile",
    words: "profile name email username account change اسم ايميل بريد حسابي اغير بروفايل",
  },
  {
    id: "security",
    topic: "settings",
    question: { en: "How do I keep my account safe?", ar: "إزاي أأمّن حسابي؟" },
    steps: {
      en: [
        "Open «Settings», then «Security».",
        "In «Password», press «Change your password»: a link to set a new one reaches you.",
        "If you think someone else signed in, press «Sign out of all devices».",
      ],
      ar: [
        "افتح «الإعدادات» وبعدين «الأمان».",
        "في «كلمة المرور» دوس «تغيير كلمة المرور»، وهيوصلك لينك تعمل بيه كلمة سر جديدة.",
        "لو حاسس إن حد تاني دخل، دوس «تسجيل الخروج من كل الأجهزة».",
      ],
    },
    to: "/settings?tab=security",
    shot: "security",
    words: "security safe password two step 2fa hacked sign out devices امان امن باسورد كلمة السر خطوتين اتهكر تسجيل خروج اجهزة",
  },
  {
    id: "appearance",
    topic: "settings",
    question: { en: "How do I change the language or use dark mode?", ar: "إزاي أغيّر اللغة أو أخلي الشكل غامق؟" },
    steps: {
      en: ["Open «Settings», then «Language and look».", "Choose «عربي» or «English».", "Choose «Light», «Dark» or «Black»."],
      ar: ["افتح «الإعدادات» وبعدين «اللغة والشكل».", "اختار «عربي» أو «English».", "اختار «فاتح» أو «داكن» أو «أسود»."],
    },
    to: "/settings?tab=appearance",
    shot: "appearance",
    words: "language arabic english dark mode light theme night لغة عربي انجليزي دارك غامق فاتح ليلي",
  },
  {
    id: "notifications",
    topic: "settings",
    question: { en: "How do I choose which notifications I get?", ar: "إزاي أختار الإشعارات اللي توصلني؟" },
    steps: {
      en: ["Open «Settings», then «Notifications».", "In «My notifications», choose what reaches you, and where."],
      ar: ["افتح «الإعدادات» وبعدين «الإشعارات».", "في «إشعاراتي» اختار إيه اللي يوصلك، وفين."],
    },
    to: "/settings?tab=notifications",
    shot: "notifications",
    words: "notification notifications alert alerts email sound new order اشعار اشعارات تنبيه تنبيهات صوت اوردر جديد",
  },
  {
    id: "activity",
    topic: "settings",
    question: { en: "Who changed what in my store?", ar: "مين عدّل إيه في المتجر؟" },
    steps: {
      en: ["Open «Settings», then «Activity log».", "Every change is there, with who made it and when.", "«Filters» and «Last 7 days» narrow it; open one to see its details."],
      ar: ["افتح «الإعدادات» وبعدين «سجل النشاط».", "كل تعديل موجود، مين عمله وإمتى.", "«الفلاتر» و«آخر ٧ أيام» بيضيقوا القايمة، وافتح أي واحد تشوف تفاصيله."],
    },
    to: "/activity",
    shot: "activity",
    words: "activity log history audit who changed deleted سجل النشاط مين عدل مين مسح تاريخ التعديلات",
  },
  {
    id: "developers",
    topic: "settings",
    question: { en: "Where are the API keys and webhooks?", ar: "فين مفاتيح الـ API والـ webhooks؟" },
    steps: {
      en: ["Open «Settings», then «For developers».", "«New API key» makes a key; «Add endpoint» sends your store's events to a link.", "«API reference» explains every call."],
      ar: ["افتح «الإعدادات» وبعدين «للمطوّرين».", "«مفتاح جديد» بيعمل مفتاح، و«إضافة رابط» بيبعت أحداث المتجر للينك.", "«توثيق الـ API» فيه شرح كل حاجة."],
    },
    to: "/settings?tab=developers",
    shot: "developers",
    words: "api key keys webhook webhooks developer integration token مفتاح مفاتيح ويب هوك مطور ربط برمجة",
  },
  // --- more account and support ----------------------------------------------
  {
    id: "suggestions",
    topic: "account",
    question: { en: "I want to suggest a feature", ar: "عايز أقترح ميزة" },
    steps: {
      en: ["Open «Contact support», then «Suggest a feature».", "Write its title and what it should do.", "Press «Send suggestion»: «Your suggestions» shows where it stands."],
      ar: ["افتح «تواصل مع الدعم» وبعدين «اقترح ميزة».", "اكتب العنوان والميزة المفروض تعمل إيه.", "دوس «إرسال الاقتراح»، و«اقتراحاتك» بتوريك وصل لفين."],
    },
    to: "/suggestions",
    shot: "suggestions",
    words: "suggest suggestion feature idea request اقترح اقتراح ميزة فكرة طلب",
  },
  {
    id: "services",
    topic: "account",
    question: { en: "Can someone do the work for me (design, photos, ads)?", ar: "فيه حد يعملّي الشغل (تصميم، تصوير، إعلانات)؟" },
    steps: {
      en: ["Open «Contact support», then «Services».", "The services the Zimos team and its partners offer are listed there, with their price.", "Choose one to ask for it."],
      ar: ["افتح «تواصل مع الدعم» وبعدين «الخدمات».", "الخدمات اللي فريق زيموس وشركاه بيقدموها موجودة هناك بسعرها.", "اختار الخدمة واطلبها."],
    },
    to: "/services",
    shot: "services",
    words: "service services design photography ads agency hire done for me خدمة خدمات تصميم تصوير اعلانات وكالة حد يعملي",
  },
];

/** The answers offered: those of pages that are switched on. */
export const HELP_QUESTIONS: readonly HelpQuestion[] = ALL_HELP_QUESTIONS.filter((q) => q.when !== false);

/**
 * A question folded for matching: lower case, no Arabic marks or tatweel, and
 * the letters merchants write either way (أ إ آ ا، ة ه، ى ي) made one.
 */
export function foldText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Words that say nothing about which question is meant. */
const NOISE = new Set(
  foldText(
    "how do i a an the to my me is are what where can of in on for and or with it this that i'm want " +
      "ازاي ازاى اعمل عايز عاوز محتاج ممكن فين ايه يعني هو هي في من على عن مع و او ده دي دا اللي ازاي ال انا لو بس اقدر عشان"
  ).split(" ")
);

/** Other words merchants use for what an answer calls something: each group is one meaning. */
const SAME = [
  "اوردر اوردرات طلب طلبات طلبيه طلبيات order orders",
  "منتج منتجات بضاعه صنف اصناف سلعه product products item items",
  "خصم خصومات تخفيض تخفيضات كوبون كوبونات برومو discount discounts coupon coupons promo",
  "شحن توصيل دليفري shipping delivery",
  "ثيم تيم قالب قوالب theme template",
  "دومين نطاق domain",
  "موظف موظفين فريق staff team employee",
  "مبيعات مبيعاتي بعت ارباح sales sold",
  "رصيد محفظه كريديت balance wallet credit",
  "مرتجع مرتجعات استرجاع ارجاع return returns refund",
].map((group) => new Set(group.split(" ")));

/** A word without the article and the letters Arabic joins to its front: وبالاوردرات is اوردرات. */
const bare = (word: string) => {
  const cut = word.replace(/^[وف]?(?:[بك]?ال|لل)/, "");
  return cut.length >= 3 ? cut : word;
};

/** Whether two words are one letter apart: one changed, added or missing, or two swapped. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  if (a.length > b.length) return a.slice(i + 1) === b.slice(i);
  if (a.length < b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

/** How surely a typed word is one of these: 1 as written, less for another word for it or a slip of the hand. */
function hitIn(list: string[], typed: string): number {
  const word = bare(typed);
  let best = 0;
  for (const other of list) {
    const w = bare(other);
    if (w === word || (word.length >= 4 && w.length >= 3 && (w.startsWith(word) || word.startsWith(w)))) return 1;
    if (SAME.some((group) => group.has(word) && group.has(w))) best = 0.9;
    else if (best === 0 && word.length >= 5 && w.length >= 5 && oneSlip(word, w)) best = 0.75;
  }
  return best;
}

/**
 * The questions a typed one most likely means, best first. A word counts more
 * in the question itself than among its other ways of asking; a word of four
 * letters or more also counts when it is the start of one (منتج / منتجات),
 * and one of five or more when it is a letter away from one.
 */
export function matchQuestions(typed: string, locale: Locale, limit = 3): { question: HelpQuestion; score: number }[] {
  const words = foldText(typed)
    .split(" ")
    .filter((w) => w.length > 1 && !NOISE.has(w));
  if (words.length === 0) return [];
  const scored = HELP_QUESTIONS.map((question) => {
    const title = foldText(question.question[locale] + " " + question.question[locale === "ar" ? "en" : "ar"]).split(" ");
    const extra = foldText(question.words).split(" ");
    let score = 0;
    for (const word of words) score += Math.max(2 * hitIn(title, word), 1.5 * hitIn(extra, word));
    return { question, score: score / Math.max(1, Math.sqrt(words.length)) };
  });
  return scored
    .filter((entry) => entry.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** The questions about the page the merchant is on, offered before they ask. */
export function questionsForPage(pathname: string, limit = 3): HelpQuestion[] {
  const on = (start: string) => start !== "/" && (pathname === start || pathname.startsWith(start + "/"));
  return HELP_QUESTIONS.filter((q) => on(q.to.split("?")[0]) || (q.pages ?? []).some(on)).slice(0, limit);
}
