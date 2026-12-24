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
  { id: "orders", label: { en: "Orders", ar: "الطلبات" } },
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
    question: { en: "How do I add a new product?", ar: "كيف أضيف منتجًا جديدًا؟" },
    steps: {
      en: [
        "Open «Products» from the menu.",
        "Press «New product».",
        "Write its name, description and price, and add its pictures.",
        "Press «Create product». It shows in your store once its status is active.",
      ],
      ar: [
        "افتح «المنتجات» من القائمة.",
        "اضغط «منتج جديد».",
        "اكتب الاسم والوصف والسعر، وارفع صور المنتج.",
        "اضغط «إنشاء المنتج». يظهر في متجرك عندما تكون حالته «نشط».",
      ],
    },
    to: "/catalog",
    shot: "add-product",
    words: "add product new item create sell اضافة اضيف منتج جديد صنف حاجة ابيع انزل الاقي الاوردرات يعني بيع فانل وازاي اعمله تزود العملاء اشوف",
  },
  {
    id: "variants",
    topic: "products",
    question: { en: "How do I add sizes or colours to a product?", ar: "كيف أضيف مقاسات أو ألوانًا لمنتج؟" },
    steps: {
      en: [
        "Open the product from «Products».",
        "In «Variants», press «Add variant».",
        "Write the size or colour, its price and its stock, and save.",
        "Repeat for each size or colour.",
      ],
      ar: [
        "افتح المنتج من «المنتجات».",
        "في قسم «المتغيرات» اضغط «إضافة متغير».",
        "اكتب المقاس أو اللون وسعره ومخزونه، واحفظ.",
        "كرر ذلك لكل مقاس أو لون.",
      ],
    },
    to: "/catalog",
    shot: "variants",
    words: "variant variants size sizes colour color option options مقاس مقاسات لون الوان الوان متغير متغيرات نوع انواع للمنتج",
  },
  {
    id: "collections",
    topic: "products",
    question: { en: "How do I group my products into collections?", ar: "كيف أقسّم منتجاتي إلى مجموعات؟" },
    steps: {
      en: [
        "From «Store editor», open «Collections».",
        "Press «New collection», name it, and choose its products.",
        "Drag a collection to change its place; the store's menus show them in this order.",
      ],
      ar: [
        "من «محرر المتجر» افتح «المجموعات».",
        "اضغط «مجموعة جديدة»، ثم سمّها واختر منتجاتها.",
        "اسحب المجموعة لتغيير مكانها، وتعرضها قوائم المتجر بالترتيب نفسه.",
      ],
    },
    to: "/catalog/collections",
    shot: "collections",
    words: "collection collections category categories group مجموعة مجموعات تصنيف تصنيفات قسم اقسام كاتيجوري لمجموعات",
  },
  {
    id: "import",
    topic: "products",
    question: { en: "How do I add many products at once?", ar: "كيف أضيف منتجات كثيرة مرة واحدة؟" },
    steps: {
      en: [
        "Open «Products».",
        "Press «Import / export».",
        "Upload your products file (CSV) and check what will be added before you confirm.",
      ],
      ar: ["افتح «المنتجات».", "اضغط «استيراد / تصدير».", "ارفع ملف المنتجات (CSV)، وراجع ما سيُضاف قبل التأكيد."],
    },
    to: "/catalog",
    shot: "add-product",
    words: "import export csv excel sheet bulk many upload استيراد تصدير اكسل شيت ملف كتير مرة واحدة رفع ارفع",
  },
  // --- orders -----------------------------------------------------------------
  {
    id: "confirm-order",
    topic: "orders",
    question: { en: "How do I confirm orders?", ar: "كيف أؤكد الطلبات؟" },
    steps: {
      en: [
        "Open «Orders», then «Confirmation queue».",
        "The new orders waiting for a call are there.",
        "Call the customer, then confirm the order or cancel it.",
      ],
      ar: ["افتح «الطلبات» ثم «قائمة التأكيد».", "تجد هناك الطلبات الجديدة التي تنتظر مكالمة.", "اتصل بالعميل، ثم أكّد الطلب أو ألغِه."],
    },
    to: "/confirmation-queue",
    shot: "confirm-order",
    words: "confirm confirmation call queue verify تاكيد اكد قائمة التاكيد اتصل كلم العميل ااكد الاوردرات",
  },
  {
    id: "orders",
    topic: "orders",
    question: { en: "Where do I find and follow my orders?", ar: "أين أجد طلباتي وأتابعها؟" },
    steps: {
      en: [
        "Open «Orders» from the menu: every order is there, the newest first.",
        "Use the tabs and «Filters» to see one status.",
        "Open an order to see its customer and products, ship it or print its invoice.",
      ],
      ar: [
        "افتح «الطلبات» من القائمة: تجد كل الطلبات، والأحدث أولًا.",
        "استخدم التبويبات و«الفلاتر» لعرض حالة واحدة.",
        "افتح الطلب تشوف العميل والمنتجات، وتشحنه أو تطبع الفاتورة.",
      ],
    },
    to: "/orders",
    shot: "orders",
    words: "orders order list ship shipping invoice print track status اوردر اوردرات طلب طلبات اشحن شحن فاتورة اطبع حالة متابعة",
  },
  {
    id: "new-order",
    topic: "orders",
    question: { en: "How do I make an order for a customer who called me?", ar: "كيف أنشئ طلبًا لعميل اتصل بي؟" },
    steps: {
      en: [
        "Open «Orders» and press «New order».",
        "Write the customer's phone, name and address.",
        "Add the products, then press «Create order».",
      ],
      ar: ["افتح «الطلبات» واضغط «طلب جديد».", "اكتب هاتف العميل واسمه وعنوانه.", "أضف المنتجات، ثم اضغط «إنشاء الطلب»."],
    },
    to: "/orders/new",
    shot: "new-order",
    words: "new order manual phone whatsapp create by hand اوردر يدوي جديد بنفسي واتساب تليفون مكالمة كلمني",
  },
  {
    id: "returns",
    topic: "orders",
    question: { en: "How do I handle returns?", ar: "كيف أتعامل مع المرتجعات؟" },
    steps: {
      en: [
        "Open «Orders», then «Returns».",
        "A customer's request waits in «Requested»: approve it or reject it.",
        "When the product comes back, mark it «Received».",
      ],
      ar: [
        "افتح «الطلبات» ثم «المرتجعات».",
        "ينتظر طلب العميل في «مطلوبة»: اقبله أو ارفضه.",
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
    question: { en: "What are lost orders?", ar: "ما الطلبات المفقودة؟" },
    steps: {
      en: [
        "They are customers who started an order and did not finish it.",
        "Open «Orders», then «Lost orders», to see who they are.",
        "Call or message them: many finish the order when you reach out.",
      ],
      ar: [
        "هي لعملاء بدأوا طلبًا ولم يكملوه.",
        "افتح «الطلبات» ثم «الطلبات المفقودة» لترى من هم.",
        "اتصل بهم أو راسلهم: كثير منهم يكمل الطلب عندما تتواصل معه.",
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
    question: { en: "How do I change how my store looks?", ar: "كيف أغيّر شكل متجري؟" },
    steps: {
      en: [
        "Open «Store editor» and press «Edit the store».",
        "Press any section on the page to change its words, pictures and colours.",
        "Press «Publish» at the top when you are done.",
      ],
      ar: [
        "افتح «محرر المتجر» واضغط «تعديل المتجر».",
        "اضغط على أي قسم في الصفحة لتغيير نصوصه وصوره وألوانه.",
        "اضغط «نشر» في الأعلى عندما تنتهي.",
      ],
    },
    to: "/website",
    shot: "edit-store",
    words: "design edit store theme look editor change homepage شكل تصميم عدل اعدل المتجر محرر الصفحة الرئيسية ثيم",
  },
  {
    id: "add-section",
    topic: "store",
    question: { en: "How do I add a new section to a page?", ar: "كيف أضيف قسمًا جديدًا إلى صفحة؟" },
    steps: {
      en: [
        "In the store editor, press «Add section» under the list of sections.",
        "Choose a section (banner, products, reviews, HTML code…).",
        "Change it as you like, then press «Publish».",
      ],
      ar: [
        "في محرر المتجر، اضغط «إضافة قسم» أسفل قائمة الأقسام.",
        "اختر القسم (بانر، منتجات، آراء العملاء، كود HTML…).",
        "عدّله كما تريد، ثم اضغط «نشر».",
      ],
    },
    to: "/website",
    shot: "editor",
    words: "section sections add block banner slider html قسم اقسام اضافة بلوك بانر سلايدر كود جديد الصفحه",
    pages: ["/website"],
  },
  {
    id: "publish",
    topic: "store",
    question: { en: "I changed my store but customers don't see it?", ar: "عدّلت متجري ولا يرى العملاء التعديل؟" },
    steps: {
      en: [
        "Your changes are kept as a draft while you edit, so nothing half-done reaches customers.",
        "Press «Publish» at the top of the store editor: customers see them at once.",
      ],
      ar: [
        "تُحفظ تعديلاتك مسودةً أثناء العمل، حتى لا يصل إلى العملاء شيء غير مكتمل.",
        "اضغط «نشر» أعلى محرر المتجر، فيراها العملاء فورًا.",
      ],
    },
    to: "/website",
    shot: "publish",
    words: "publish draft live not showing save changes visible نشر انشر مسودة مش ظاهر مش شايفين التعديل ظهور حفظ المتجر والعملاء",
    pages: ["/website"],
  },
  {
    id: "add-page",
    topic: "store",
    question: { en: "How do I add a page like About us or a return policy?", ar: "كيف أضيف صفحة مثل «من نحن» أو «سياسة الاسترجاع»؟" },
    steps: {
      en: [
        "Open «Store editor».",
        "Press «Add a page» above the list of pages.",
        "Choose the page, write it, then press «Publish».",
        "«Show in menus» puts its link in the store's menu.",
      ],
      ar: [
        "افتح «محرر المتجر».",
        "اضغط «إضافة صفحة» أعلى قائمة الصفحات.",
        "اختر الصفحة واكتبها، ثم اضغط «نشر».",
        "يضع «ظهورها في القوائم» رابطها في قائمة المتجر.",
      ],
    },
    to: "/website",
    shot: "add-page",
    words: "page pages about policy contact faq privacy terms صفحة صفحات من نحن سياسة الاسترجاع الخصوصية تواصل اسئلة شائعة",
  },
  {
    id: "logo",
    topic: "store",
    question: { en: "How do I change my logo and colours?", ar: "كيف أغيّر الشعار والألوان؟" },
    steps: {
      en: [
        "Open «Settings», then «Store identity».",
        "Press «Upload logo» and choose your logo.",
        "Pick your store's colours, then press «Save».",
      ],
      ar: ["افتح «الإعدادات» ثم «هوية المتجر».", "اضغط «رفع الشعار» واختر شعارك.", "اختر ألوان متجرك، ثم اضغط «حفظ»."],
    },
    to: "/settings?tab=identity",
    shot: "identity",
    words: "logo colour color colors brand identity name icon لوجو شعار الوان لون هوية اسم المتجر براند اللوجو",
  },
  {
    id: "seo",
    topic: "store",
    question: { en: "How does my store show up on Google?", ar: "كيف يظهر متجري في جوجل؟" },
    steps: {
      en: [
        "Open «Store settings», then «SEO».",
        "Write your store's title and a short description of what you sell.",
        "Press «Save changes». The preview shows how it looks in a search.",
      ],
      ar: [
        "افتح «إعدادات المتجر» ثم «SEO».",
        "اكتب عنوان متجرك ووصفًا قصيرًا لما تبيعه.",
        "اضغط «حفظ التغييرات». توضح المعاينة شكله في نتائج البحث.",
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
    question: { en: "What is a funnel and how do I make one?", ar: "ما مسار البيع، وكيف أنشئه؟" },
    steps: {
      en: [
        "A funnel is a sales page for one product that takes the customer straight to ordering, good for ads.",
        "Open «Funnels» and press «New funnel».",
        "Choose a template, change its words and pictures, then publish it and use its link in your ad.",
      ],
      ar: [
        "مسار البيع صفحة بيع لمنتج واحد تنقل العميل مباشرة إلى الطلب، وتناسب الإعلانات.",
        "افتح «مسارات البيع» واضغط «مسار بيع جديد».",
        "اختر قالبًا، وغيّر نصوصه وصوره، ثم انشره واستخدم رابطه في إعلانك.",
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
    question: { en: "How do I make a discount code?", ar: "كيف أنشئ كود خصم؟" },
    steps: {
      en: [
        "Open «Offers & discounts», then «Discount codes».",
        "Press «New code».",
        "Write the code and its discount, choose when it works, and save.",
      ],
      ar: ["افتح «العروض والخصومات» ثم «رموز الخصم».", "اضغط «كود جديد».", "اكتب الكود وقيمة الخصم، وحدد إمتى يشتغل، واحفظ."],
    },
    to: "/discounts",
    shot: "discounts",
    words: "discount code coupon promo sale percent كود خصم كوبون برومو تخفيض نسبة",
  },
  {
    id: "bundles",
    topic: "offers",
    question: { en: "How do I sell several products together as a bundle?", ar: "كيف أبيع عدة منتجات معًا في باقة؟" },
    steps: {
      en: ["Open «Offers & discounts», then «Bundles».", "Press «New bundle».", "Choose its products and its price, and save."],
      ar: ["افتح «العروض والخصومات» ثم «الباقات».", "اضغط «باقة جديدة».", "اختر منتجاتها وسعرها، ثم احفظ."],
    },
    to: "/offers/bundles",
    shot: "bundles",
    words: "bundle bundles pack set together buy 2 باقة باقات عرض مجموعة اشتري 2 مع بعض كذا منتج",
  },
  {
    id: "offers",
    topic: "offers",
    question: { en: "Which offers can raise my sales?", ar: "ما العروض التي قد تزيد مبيعاتي؟" },
    steps: {
      en: [
        "Open «Offers & discounts».",
        "The offers are grouped by what they do: raise the order's value, give a reason to buy now, and bring customers.",
        "Open one to see what it does, then turn it on.",
      ],
      ar: [
        "افتح «العروض والخصومات».",
        "العروض مقسّمة حسب ما تفعله: رفع قيمة الطلب، وإعطاء سبب للشراء الآن، وجلب العملاء.",
        "افتح أي عرض لترى ما يفعله، ثم فعّله.",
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
    question: { en: "How do I set the shipping price for each governorate?", ar: "كيف أحدد سعر الشحن لكل محافظة؟" },
    steps: {
      en: [
        "Open «Shipping & Tax», then «Shipping prices».",
        "Write a default price, and from what amount shipping is free.",
        "Change the price of any governorate, then press «Save shipping prices».",
      ],
      ar: [
        "افتح «الشحن والضرائب» ثم «أسعار الشحن».",
        "اكتب السعر الافتراضي، والمبلغ الذي يصبح الشحن بعده مجانيًا.",
        "غيّر سعر أي محافظة، ثم اضغط «حفظ أسعار الشحن».",
      ],
    },
    to: "/shipping",
    shot: "shipping",
    words: "shipping delivery price governorate city zone free courier شحن توصيل سعر محافظة محافظات مدينة منطقة مجاني مندوب",
  },
  {
    id: "payments",
    topic: "shipping",
    question: { en: "How do I get paid by InstaPay or a wallet?", ar: "كيف أستقبل المدفوعات عبر إنستاباي أو محفظة؟" },
    steps: {
      en: [
        "Open «Payments».",
        "Press «Add a method» and choose InstaPay or the wallet.",
        "Write your number: customers see it at checkout. Cash on delivery stays on.",
      ],
      ar: [
        "افتح «المدفوعات».",
        "اضغط «إضافة طريقة» واختر إنستاباي أو المحفظة.",
        "اكتب رقمك، ويراه العملاء عند إتمام الطلب. يبقى الدفع عند الاستلام مفعّلًا.",
      ],
    },
    to: "/payments",
    shot: "payments",
    words: "payment payments instapay wallet vodafone cash online pay card cod دفع مدفوعات انستاباي محفظة فودافون كاش اونلاين فيزا كارت الدفع عند الاستلام فلوس بانستاباي",
  },
  // --- customers --------------------------------------------------------------
  {
    id: "customers",
    topic: "customers",
    question: { en: "Where are my customers' details?", ar: "أين بيانات عملائي؟" },
    steps: {
      en: [
        "Open «Customers»: everyone who ordered or left their number is there.",
        "Open a customer to see their orders.",
        "«Export CSV» downloads the list.",
      ],
      ar: [
        "افتح «العملاء»: تجد كل من طلب أو ترك رقمه.",
        "افتح أي عميل تشوف طلباته.",
        "ينزّل «تصدير CSV» القائمة.",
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
    question: { en: "Where do I see my sales and profit?", ar: "أين أرى مبيعاتي وأرباحي؟" },
    steps: {
      en: [
        "Open «Analytics».",
        "Choose the period at the top: the sales, the orders and the visits are for that period.",
        "«Profit» shows what is left after costs and ad spend.",
      ],
      ar: [
        "افتح «التحليلات».",
        "اختر الفترة من الأعلى: المبيعات والطلبات والزيارات تخص تلك الفترة.",
        "تعرض «الأرباح» ما يتبقى بعد التكاليف ومصاريف الإعلانات.",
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
    question: { en: "How do I add someone from my team?", ar: "كيف أضيف شخصًا من فريقي؟" },
    steps: {
      en: [
        "Open «Settings», then «Team».",
        "Press «Invite member» and write their email.",
        "Choose what they can do; they get an invite to join.",
      ],
      ar: ["افتح «الإعدادات» ثم «الفريق».", "اضغط «دعوة عضو» واكتب بريده الإلكتروني.", "اختر صلاحياته، وتصله دعوة للانضمام."],
    },
    to: "/settings?tab=members",
    shot: "members",
    words: "team member members invite staff employee access permission فريق عضو اعضاء دعوة موظف صلاحيات صلاحية شريك يساعدني",
  },
  {
    id: "plan",
    topic: "account",
    question: { en: "What is my plan and where are my invoices?", ar: "ما خطتي، وأين فواتيري؟" },
    steps: {
      en: ["Open «My Plan».", "«Plans» shows your plan and the others.", "«Usage» shows what you used, and «Invoices» what you paid."],
      ar: ["افتح «خطتي».", "تعرض «الخطط» خطتك والخطط الأخرى.", "يعرض «الاستخدام» ما استخدمته، وتعرض «الفواتير» ما دفعته."],
    },
    to: "/subscription",
    shot: "subscription",
    words: "plan subscription billing invoice invoices pay upgrade price خطة خطتي باقة اشتراك فاتورة فواتير دفع ترقية سعر وفين",
  },
  {
    id: "support",
    topic: "account",
    question: { en: "I want to talk to support", ar: "أريد التحدث إلى الدعم" },
    steps: {
      en: ["Open «Contact support».", "Press «New ticket» and write your problem.", "The Zimos team replies in the ticket."],
      ar: ["افتح «تواصل مع الدعم».", "اضغط «تذكرة جديدة» واكتب مشكلتك.", "يرد فريق زيموس داخل التذكرة."],
    },
    to: "/support",
    shot: "support",
    words: "support help contact ticket problem issue team human دعم مساعدة تواصل تذكرة مشكلة كلم حد اكلم",
  },
  // --- more about products ----------------------------------------------------
  {
    id: "product-page",
    topic: "products",
    question: { en: "What can I change on a product's page?", ar: "ماذا يمكنني أن أعدّل في صفحة المنتج؟" },
    steps: {
      en: [
        "Open «Products» and press the product.",
        "«Basics» holds its name, description, status and price; press «Save basics» after a change.",
        "Below are «Images», «Video», «Variants», «Offers» and «Custom fields», each saved on its own.",
      ],
      ar: [
        "افتح «المنتجات» واضغط على المنتج.",
        "تجد في «البيانات الأساسية» الاسم والوصف والحالة والسعر؛ اضغط «حفظ البيانات الأساسية» بعد أي تعديل.",
        "تحتها «الصور» و«الفيديو» و«المتغيرات» و«العروض» و«حقول مخصصة»، ويُحفظ كل قسم منها وحده.",
      ],
    },
    to: "/catalog",
    shot: "edit-product",
    words: "edit product price description status hide draft active change تعديل عدل منتج سعر وصف حالة اخفي مسودة نشط اغير اعدله",
  },
  {
    id: "product-video",
    topic: "products",
    question: { en: "How do I add a video to a product?", ar: "كيف أضيف فيديو إلى منتج؟" },
    steps: {
      en: ["Open the product from «Products».", "In «Video», press «Upload a video», or paste a video link (YouTube, TikTok…).", "It shows beside the product's pictures in the store."],
      ar: ["افتح المنتج من «المنتجات».", "في قسم «الفيديو» اضغط «ارفع فيديو»، أو الصق رابط فيديو (يوتيوب، تيك توك…).", "يظهر بجانب صور المنتج في المتجر."],
    },
    to: "/catalog",
    shot: "edit-product",
    words: "video youtube tiktok reel clip فيديو يوتيوب تيك توك ريل مقطع للمنتج",
  },
  {
    id: "reviews",
    topic: "products",
    question: { en: "How do I show my customers' reviews?", ar: "كيف أعرض تقييمات عملائي؟" },
    steps: {
      en: [
        "Open «Products», then «Reviews».",
        "A new review waits in «Waiting for you»: show it in the store or hide it.",
        "«Add a review from another site» adds one a customer left you elsewhere.",
      ],
      ar: [
        "افتح «المنتجات» ثم «التقييمات».",
        "ينتظر التقييم الجديد في «تنتظر موافقتك»: أظهره في المتجر أو أخفِه.",
        "يضيف «إضافة تقييم من مصدر خارجي» تقييمًا كتبه لك عميل في مكان آخر.",
      ],
    },
    to: "/reviews",
    shot: "reviews",
    words: "review reviews rating stars feedback opinion تقييم تقييمات اراء رأي نجوم ريفيو ريفيوهات العملاء",
  },
  {
    id: "product-questions",
    topic: "products",
    question: { en: "How do I answer customers' questions on a product?", ar: "كيف أجيب عن أسئلة العملاء حول منتج؟" },
    steps: {
      en: ["Open «Products», then «Questions».", "A new question waits in «Waiting for an answer».", "Write your answer: it shows under the product in «Published»."],
      ar: ["افتح «المنتجات» ثم «الأسئلة».", "ينتظر السؤال الجديد في «بانتظار الرد».", "اكتب إجابتك، وتظهر أسفل المنتج في «منشورة»."],
    },
    to: "/questions",
    shot: "product-questions",
    words: "question questions ask answer reply faq سؤال اسئلة استفسار رد ارد المنتج",
    when: PRODUCT_QUESTIONS_ENABLED,
  },
  {
    id: "size-charts",
    topic: "products",
    question: { en: "How do I add a size chart?", ar: "كيف أضيف جدول مقاسات؟" },
    steps: {
      en: ["Open «Products», then «Size charts».", "Press «New size chart» and write the sizes and their measures.", "Choose the products it shows on, and save."],
      ar: ["افتح «المنتجات» ثم «جداول المقاسات».", "اضغط «جدول مقاسات جديد» واكتب المقاسات وقياساتها.", "اختر المنتجات التي يظهر عليها، ثم احفظ."],
    },
    to: "/size-charts",
    shot: "size-charts",
    words: "size chart guide measure measurements table جدول مقاسات مقاس دليل قياس قياسات",
    when: SIZE_CHARTS_ENABLED,
  },
  {
    id: "media",
    topic: "products",
    question: { en: "Where are all the pictures I uploaded?", ar: "أين كل الصور التي رفعتها؟" },
    steps: {
      en: ["Open «Products», then «Media library».", "Every picture of the store is there; «Upload images» adds more.", "«Copy image link» gives its link, to use anywhere."],
      ar: ["افتح «المنتجات» ثم «مكتبة الصور».", "تجد هناك كل صور المتجر، ويضيف «ارفع صور» غيرها.", "يعطيك «انسخ رابط الصورة» رابطها لتستخدمه في أي مكان."],
    },
    to: "/media",
    shot: "media",
    words: "media library images pictures photos gallery upload مكتبة صور صوره الصور ارفع جاليري لينك",
  },
  {
    id: "digital",
    topic: "products",
    question: { en: "How do I sell a file, like an e-book or a template?", ar: "كيف أبيع ملفًا، مثل كتاب إلكتروني أو قالب؟" },
    steps: {
      en: [
        "Open «Products», then «Digital products».",
        "Press «New product», and add its file from «File library».",
        "«Delivery» sets how the customer gets it once they pay.",
      ],
      ar: [
        "افتح «المنتجات» ثم «المنتجات الرقمية».",
        "اضغط «منتج جديد»، وأضف ملفه من «مكتبة الملفات».",
        "يحدد «التسليم» كيف يستلمه العميل بعد الدفع.",
      ],
    },
    to: "/digital",
    shot: "digital",
    words: "digital file ebook pdf download template رقمي رقمية ملف كتاب الكتروني تحميل تمبلت",
  },
  {
    id: "courses",
    topic: "products",
    question: { en: "How do I sell a course?", ar: "كيف أبيع كورسًا؟" },
    steps: {
      en: ["Open «Products», then «Courses».", "Press «New course», and add its lessons.", "Customers who buy it open its lessons from their account."],
      ar: ["افتح «المنتجات» ثم «الكورسات».", "اضغط «كورس جديد»، وأضف دروسه.", "من يشتريه من العملاء يفتح الدروس من حسابه."],
    },
    to: "/courses",
    shot: "courses",
    words: "course courses lesson lessons class teach online كورس كورسات دورة درس دروس تعليم شرح",
  },
  {
    id: "shoppable",
    topic: "products",
    question: { en: "What are shoppable images?", ar: "ما الصور التفاعلية؟" },
    steps: {
      en: [
        "A picture with your products marked on it: the customer taps one and goes to it.",
        "Open «Products», then «Shoppable images», and press «New image».",
        "Upload the picture, put your products on it, then add it to a page in the store editor.",
      ],
      ar: [
        "صورة عليها منتجاتك متعلّم مكانها: العميل يدوس على المنتج يروحله.",
        "افتح «المنتجات» ثم «الصور التفاعلية»، واضغط «صورة جديدة».",
        "ارفع الصورة وضع منتجاتك عليها، ثم أضفها إلى صفحة من محرر المتجر.",
      ],
    },
    to: "/shoppable-images",
    shot: "shoppable",
    words: "shoppable image tag products lookbook shop the look صورة تفاعلية تفاعليه علم المنتجات لوك يعني صور",
  },
  // --- more about orders ------------------------------------------------------
  {
    id: "orders-board",
    topic: "orders",
    question: { en: "Can I see my orders as a board by status?", ar: "أقدر أشوف الطلبات كلوحة حسب الحالة؟" },
    steps: {
      en: ["Open «Orders» and press «Tools».", "Press «Board»: every status is a column, with its orders under it.", "«Refresh» brings the newest orders."],
      ar: ["افتح «الطلبات» واضغط «أدوات».", "اضغط «اللوحة»: كل حالة عمود، وتحته طلباته.", "يجلب «تحديث» أحدث الطلبات."],
    },
    to: "/orders/board",
    shot: "orders-board",
    words: "board kanban columns status view لوحة اعمدة كانبان حالات عرض الاوردرات",
    pages: ["/orders"],
  },
  {
    id: "fraud",
    topic: "orders",
    question: { en: "How do I stop fake orders?", ar: "كيف أوقف الطلبات الوهمية؟" },
    steps: {
      en: [
        "Open «Orders», then «Fraud protection».",
        "In «Rules», turn on the checks you want, such as orders from a phone that never takes delivery.",
        "Orders that fail them wait in «Flagged»; block a phone or an address in «Blocked».",
      ],
      ar: [
        "افتح «الطلبات» ثم «الحماية من الاحتيال».",
        "من «القواعد» فعّل الفحوص التي تريدها، مثل الطلبات من رقم لا يستلم أبدًا.",
        "الطلبات التي لا تجتاز الفحوص تنتظر في «المشتبه بها»؛ ويمكنك حظر رقم أو عنوان من «المحظورون».",
      ],
    },
    to: "/fraud",
    shot: "fraud",
    words: "fraud fake spam block blocked scam phone ban وهمي وهمية فيك احتيال نصب حظر احظر بلوك رقم مزعج الاوردرات",
  },
  {
    id: "settlements",
    topic: "orders",
    question: { en: "How do I follow the cash the couriers collected?", ar: "كيف أتابع النقد الذي حصّلته شركات الشحن؟" },
    steps: {
      en: [
        "Open «Orders», then «COD settlements».",
        "«With couriers» shows the cash each courier collected and still owes you.",
        "When a courier pays you, press «Record a transfer».",
      ],
      ar: [
        "افتح «الطلبات» ثم «تحصيل الشحن».",
        "يعرض «لدى شركات الشحن» ما حصّلته كل شركة ولم تحوّله إليك بعد.",
        "عندما تحوّل لك شركة الشحن، اضغط «تسجيل تحويل».",
      ],
    },
    to: "/settlements",
    shot: "settlements",
    words: "cod cash settlement settlements courier collected transfer money bosta aramex تحصيل تسوية تسويات فلوس شركة الشحن حولت تحويل كاش بوسطة",
  },
  {
    id: "pos",
    topic: "orders",
    question: { en: "How do I record a sale in my shop?", ar: "كيف أسجل عملية بيع في المحل؟" },
    steps: {
      en: [
        "Open «Orders», then «Point of sale».",
        "Search for the product by name, code or barcode, and add it.",
        "Write the customer's phone if you like, choose «Cash» or «Card», and press «Pay».",
      ],
      ar: [
        "افتح «الطلبات» ثم «نقطة البيع».",
        "ابحث عن المنتج بالاسم أو الكود أو الباركود، ثم أضفه.",
        "اكتب هاتف العميل إن أردت، واختر «نقدًا» أو «بطاقة»، ثم اضغط «الدفع».",
      ],
    },
    to: "/pos",
    shot: "pos",
    words: "pos point of sale shop till cashier barcode in store offline محل كاشير نقطة البيع باركود فرع بيع بيعه",
    when: POS_ENABLED,
  },
  // --- more about the store ---------------------------------------------------
  {
    id: "social-whatsapp",
    topic: "store",
    question: { en: "How do I add my social links and a WhatsApp button?", ar: "كيف أضيف روابط التواصل الاجتماعي وزر واتساب؟" },
    steps: {
      en: [
        "Open «Store settings», then «General».",
        "In «Social links», write your page links: they show at the bottom of the store.",
        "In «Floating WhatsApp button», turn on «Show the button» and write your number, then save.",
      ],
      ar: [
        "افتح «إعدادات المتجر» ثم «عام».",
        "في «روابط التواصل» اكتب روابط صفحاتك، وتظهر أسفل المتجر.",
        "في «زر واتساب العائم» فعّل «إظهار الزر» واكتب رقمك، ثم احفظ.",
      ],
    },
    to: "/store-settings/general",
    shot: "store-general",
    words: "social facebook instagram tiktok links whatsapp button chat footer سوشيال فيسبوك انستجرام تيك توك لينكات روابط واتساب زرار زر شات السوشيال وزرار المتجر",
  },
  {
    id: "favicon",
    topic: "store",
    question: { en: "How do I change the icon on my store's browser tab?", ar: "كيف أغيّر أيقونة متجري في تبويب المتصفح؟" },
    steps: {
      en: ["Open «Store settings», then «General».", "In «Store identity», press «Upload icon», or «Choose from library».", "Press «Save changes»."],
      ar: ["افتح «إعدادات المتجر» ثم «عام».", "في «هوية المتجر» اضغط «رفع أيقونة»، أو «اختيار من المكتبة».", "اضغط «حفظ التغييرات»."],
    },
    to: "/store-settings/general",
    shot: "store-general",
    words: "favicon icon tab browser ايقونة ايقونه فافيكون تاب المتصفح الايقونه بتظهر المتجر",
  },
  {
    id: "cart",
    topic: "store",
    question: { en: "How do I change how the cart opens in my store?", ar: "كيف أغيّر طريقة فتح السلة في متجري؟" },
    steps: {
      en: ["Open «Store settings», then «Cart behavior».", "Choose «When the cart opens» and «How it appears».", "«Play again» shows it, then press «Save changes»."],
      ar: ["افتح «إعدادات المتجر» ثم «سلوك السلة».", "اختر «متى تفتح السلة» و«طريقة الظهور».", "يعرضها لك «إعادة التشغيل»، ثم اضغط «حفظ التغييرات»."],
    },
    to: "/store-settings/cart",
    shot: "store-cart",
    words: "cart drawer basket add to cart popup open سلة السلة عربة الشراء اضف للسلة تفتح المتجر",
  },
  {
    id: "customer-accounts",
    topic: "store",
    question: { en: "Can customers make an account in my store?", ar: "هل يستطيع العملاء إنشاء حساب في متجري؟" },
    steps: {
      en: ["Open «Store settings», then «Customer accounts».", "Choose «How customers sign in».", "Signed-in customers see their orders without asking you."],
      ar: ["افتح «إعدادات المتجر» ثم «حسابات العملاء».", "اختر «طريقة تسجيل دخول العميل».", "من يسجل دخوله من العملاء يرى طلباته دون أن يسألك."],
    },
    to: "/store-settings/customer-accounts",
    shot: "customer-accounts",
    words: "customer account accounts login sign in register حساب حسابات تسجيل دخول العميل ريجستر يقدروا يعملوا",
  },
  {
    id: "fonts",
    topic: "store",
    question: { en: "How do I change my store's font?", ar: "كيف أغيّر خط متجري؟" },
    steps: {
      en: ["Open «Settings», then «Store fonts».", "Choose a font for each language.", "Press «Save fonts»."],
      ar: ["افتح «الإعدادات» ثم «خطوط المتجر».", "اختر خطًا لكل لغة.", "اضغط «حفظ الخطوط»."],
    },
    to: "/settings?tab=fonts",
    shot: "fonts",
    words: "font fonts typeface text writing خط خطوط الكتابة فونت المتجر",
  },
  {
    id: "blog",
    topic: "store",
    question: { en: "How do I write articles on my store?", ar: "كيف أكتب مقالات في متجري؟" },
    steps: {
      en: ["Open «Store editor», then «Blog».", "Press «New post», write it and add a picture.", "Publish it: it shows in your store's blog."],
      ar: ["افتح «محرر المتجر» ثم «المدونة».", "اضغط «مقال جديد»، واكتبه وأضف صورة.", "انشره، ويظهر في مدونة متجرك."],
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
    question: { en: "How do I connect the Facebook or TikTok pixel?", ar: "كيف أربط بيكسل فيسبوك أو تيك توك؟" },
    steps: {
      en: [
        "Open «Marketing».",
        "In «Tracking tools», press «Connect Meta (Facebook & Instagram)», «Connect TikTok», or the one you advertise on.",
        "Paste the pixel's ID from the ads account, and save: visits and orders reach your ads.",
      ],
      ar: [
        "افتح «التسويق».",
        "في «أدوات التتبع» اضغط «ربط Meta (Facebook & Instagram)» أو «ربط TikTok» أو المنصة التي تعلن عليها.",
        "الصق رقم البيكسل من حساب الإعلانات ثم احفظ، فتصل الزيارات والطلبات إلى إعلاناتك.",
      ],
    },
    to: "/marketing",
    shot: "marketing",
    words: "pixel facebook meta tiktok snapchat google analytics gtm tag tracking conversion api بيكسل بكسل فيسبوك ميتا تيك توك سناب جوجل تتبع ربط",
  },
  {
    id: "tracked-link",
    topic: "marketing",
    question: { en: "How do I know which ad brought each order?", ar: "كيف أعرف الإعلان الذي جلب كل طلب؟" },
    steps: {
      en: [
        "Open «Marketing», and in «Tracked link for an ad» choose where you advertise.",
        "Write the campaign's name, choose the store page, and press «Copy link»; use that link in the ad.",
        "Then «Analytics» → «Sales sources» shows the visits and sales each one brought.",
      ],
      ar: [
        "افتح «التسويق»، وفي «رابط متتبع لإعلان» اختر أين تعلن.",
        "اكتب اسم الحملة، واختر صفحة المتجر، واضغط «انسخ الرابط»، ثم استخدم هذا الرابط في الإعلان.",
        "بعدها تعرض «التحليلات» ← «مصادر المبيعات» الزيارات والمبيعات التي جلبها كل إعلان.",
      ],
    },
    to: "/marketing",
    shot: "marketing",
    words: "utm link campaign which ad source track tracked لينك متتبع حملة انهي اعلان مصدر جاب منين الاوردر",
  },
  {
    id: "automations",
    topic: "marketing",
    question: { en: "How do I send WhatsApp messages automatically?", ar: "كيف أرسل رسائل واتساب تلقائيًا؟" },
    steps: {
      en: [
        "Open «Marketing», then «Automations», and press «Connect WhatsApp» once.",
        "In «Ready-made automations» choose one, like «Order confirmation on WhatsApp» or «Order shipped».",
        "Press «Switch on»: it sends by itself each time.",
      ],
      ar: [
        "افتح «التسويق» ثم «الأتمتة»، واضغط «ربط واتساب» مرة واحدة.",
        "من «أتمتة جاهزة» اختر واحدة، مثل «تأكيد الطلب عبر واتساب» أو «تم شحن الطلب».",
        "اضغط «تفعيل»، فتُرسل وحدها في كل مرة.",
      ],
    },
    to: "/automations",
    shot: "automations",
    words: "automation automations automatic whatsapp message send flow abandoned shipped confirm اتمتة اوتوماتيك تلقائي رسايل رسالة واتساب ابعت فلو",
  },
  {
    id: "whatsapp-message",
    topic: "marketing",
    question: { en: "How do I change the WhatsApp order confirmation message?", ar: "كيف أغيّر رسالة تأكيد الطلب على واتساب؟" },
    steps: {
      en: [
        "Open «Settings», then «WhatsApp message».",
        "Write your message; press «Customer name», «Order number» or «Total» to put them in it.",
        "Press «Save message».",
      ],
      ar: [
        "افتح «الإعدادات» ثم «رسالة واتساب».",
        "اكتب رسالتك؛ واضغط «اسم العميل» أو «رقم الطلب» أو «الإجمالي» لإضافتها إلى النص.",
        "اضغط «حفظ الرسالة».",
      ],
    },
    to: "/settings?tab=whatsapp-message",
    shot: "whatsapp-message",
    words: "whatsapp message text template confirmation wording نص رسالة واتساب تاكيد تمبلت الكلام الاوردر",
  },
  {
    id: "inbox",
    topic: "marketing",
    question: { en: "Where do I read my customers' WhatsApp messages?", ar: "أين أقرأ رسائل عملائي على واتساب؟" },
    steps: {
      en: ["Open «Customers», then «Messages».", "The first time, press «Connect WhatsApp».", "Every chat is there, and you reply from it."],
      ar: ["افتح «العملاء» ثم «الرسائل».", "في المرة الأولى، اضغط «اربط واتساب».", "كل المحادثات هناك، وبترد منها."],
    },
    to: "/inbox",
    shot: "inbox",
    words: "inbox messages chat chats whatsapp reply conversation رسائل رسايل شات محادثة محادثات واتساب ارد انبوكس العملاء",
  },
  // --- more offers and customers ---------------------------------------------
  {
    id: "gift-cards",
    topic: "offers",
    question: { en: "How do I make a gift card?", ar: "كيف أنشئ بطاقة هدية؟" },
    steps: {
      en: ["Open «Offers & discounts», then «Gift cards».", "Press «Issue gift card» and choose its value.", "«Copy link» gives it to send to the customer."],
      ar: ["افتح «العروض والخصومات» ثم «بطاقات الهدايا».", "اضغط «إنشاء بطاقة هدية» واختر قيمتها.", "يعطيك «نسخ الرابط» رابطها لترسله إلى العميل."],
    },
    to: "/gift-cards",
    shot: "gift-cards",
    words: "gift card cards voucher present balance بطاقة هدية هدايا جيفت كارت قسيمة رصيد",
    when: GIFT_CARDS_ENABLED,
  },
  {
    id: "loyalty",
    topic: "customers",
    question: { en: "How do I reward customers with points?", ar: "كيف أكافئ العملاء بالنقاط؟" },
    steps: {
      en: [
        "Open «Customers», then «Loyalty & rewards».",
        "In «Earning points» write how many points each 1 EGP gives, and in «Spending points» what a point is worth.",
        "Turn the programme on: customers earn points on each order and spend them on the next.",
      ],
      ar: [
        "افتح «العملاء» ثم «الولاء والمكافآت».",
        "في «كسب النقاط» اكتب عدد النقاط لكل جنيه، وفي «استخدام النقاط» قيمة النقطة.",
        "فعّل البرنامج: يكسب العملاء نقاطًا مع كل طلب ويستخدمونها في الطلب التالي.",
      ],
    },
    to: "/loyalty",
    shot: "loyalty",
    words: "loyalty points rewards reward cashback vip ولاء نقاط مكافأة مكافآت كاش باك بنقاط",
    when: LOYALTY_ENABLED,
  },
  // --- more numbers -----------------------------------------------------------
  {
    id: "realtime",
    topic: "analytics",
    question: { en: "Who is on my store right now?", ar: "من يتصفح متجري الآن؟" },
    steps: {
      en: [
        "Open «Analytics», then «Realtime».",
        "The map shows where today's visitors are, and «In the last 10 minutes» who is on the store now.",
        "«Checking out now» and «Latest purchases» show who is buying.",
      ],
      ar: [
        "افتح «التحليلات» ثم «مباشر الآن».",
        "توضح الخريطة أماكن زوار اليوم، ويعرض «خلال آخر 10 دقائق» من في المتجر الآن.",
        "يعرض «يُتمّون الطلب الآن» و«أحدث المشتريات» من يشتري.",
      ],
    },
    to: "/analytics/realtime",
    shot: "realtime",
    words: "realtime live now online visitors map right now مباشر لايف دلوقتي الان زوار خريطة داخل مين",
  },
  {
    id: "visitors",
    topic: "analytics",
    question: { en: "Where do my visitors come from?", ar: "زوار متجري جايين منين؟" },
    steps: {
      en: ["Open «Analytics», then «Visitors».", "Choose the period: «Today», «7 days» or «30 days».", "«Campaigns» and «Governorates» show where they came from."],
      ar: ["افتح «التحليلات» ثم «الزوار».", "اختر الفترة: «اليوم» أو «7 أيام» أو «30 يومًا».", "تعرض «الحملات» و«المحافظات» من أين جاؤوا."],
    },
    to: "/analytics/visitors",
    shot: "visitors",
    words: "visitors visits traffic where from governorate campaign زوار زيارات ترافيك جايين منين محافظات",
    when: VISITORS_ENABLED,
  },
  {
    id: "attribution",
    topic: "analytics",
    question: { en: "Which source brings me the most sales?", ar: "أي مصدر يجلب لي أكثر المبيعات؟" },
    steps: {
      en: ["Open «Analytics», then «Sales sources».", "«By Source» shows the visits and sales of each: Facebook, TikTok, Google…", "Choose «Campaign» or «Ad content» to compare your ads."],
      ar: ["افتح «التحليلات» ثم «مصادر المبيعات».", "يعرض «حسب المصدر» زيارات كل مصدر ومبيعاته: فيسبوك، تيك توك، جوجل…", "اختر «الحملة» أو «محتوى الإعلان» لمقارنة إعلاناتك."],
    },
    to: "/analytics/attribution",
    shot: "attribution",
    words: "attribution source sources utm campaign best channel roas مصدر مصادر المبيعات حملة احسن قناة انهي بيجيبلي مبيعات اكتر",
  },
  {
    id: "profit",
    topic: "analytics",
    question: { en: "How do I see my real profit after costs?", ar: "كيف أعرف ربحي الفعلي بعد التكاليف؟" },
    steps: {
      en: [
        "Open «Analytics», then «Profit».",
        "Add your costs in «Costs» (product cost, packing, salaries…).",
        "The «Profit statement» then shows what is left after costs and ad spend, «By day», «By product» or «By campaign».",
      ],
      ar: [
        "افتح «التحليلات» ثم «الأرباح».",
        "أضف تكاليفك في «التكاليف» (تكلفة المنتج، التغليف، الرواتب…).",
        "تعرض «قائمة الأرباح» بعد ذلك ما يتبقى بعد التكاليف ومصاريف الإعلانات، «حسب اليوم» أو «حسب المنتج» أو «حسب الحملة».",
      ],
    },
    to: "/profit",
    shot: "profit",
    words: "profit net cost costs margin real earn earnings مكسب ربح ارباح صافي تكلفة تكاليف هامش مكسبي الحقيقي",
  },
  {
    id: "ads",
    topic: "analytics",
    question: { en: "How do I record what I spend on ads?", ar: "كيف أسجل ما أنفقه على الإعلانات؟" },
    steps: {
      en: ["Open «Analytics», then «Ad spend».", "Press «Add spend» for each campaign, or «Import CSV» from the ads account.", "Profit and «Sales sources» then count it."],
      ar: ["افتح «التحليلات» ثم «مصاريف الإعلانات».", "اضغط «أضف إنفاقًا» لكل حملة، أو «استيراد CSV» من حساب الإعلانات.", "بعدها تحسبه الأرباح و«مصادر المبيعات»."],
    },
    to: "/ads",
    shot: "ads",
    words: "ad spend ads cost budget facebook ads spent مصاريف الاعلانات اعلانات صرف ميزانية دفعت",
  },
  // --- my account and settings ------------------------------------------------
  {
    id: "profile",
    topic: "settings",
    question: { en: "How do I change my name or email?", ar: "كيف أغيّر اسمي أو بريدي الإلكتروني؟" },
    steps: {
      en: ["Open «Settings», then «Profile».", "Write your name and press «Save name».", "«Change email» changes the email you sign in with."],
      ar: ["افتح «الإعدادات» ثم «الملف الشخصي».", "اكتب اسمك واضغط «حفظ الاسم».", "يغيّر «تغيير البريد الإلكتروني» البريد الذي تسجل الدخول به."],
    },
    to: "/settings?tab=profile",
    shot: "profile",
    words: "profile name email username account change اسم ايميل بريد حسابي اغير بروفايل ايميلي",
  },
  {
    id: "security",
    topic: "settings",
    question: { en: "How do I keep my account safe?", ar: "كيف أحافظ على أمان حسابي؟" },
    steps: {
      en: [
        "Open «Settings», then «Security».",
        "In «Password», press «Change your password»: a link to set a new one reaches you.",
        "If you think someone else signed in, press «Sign out of all devices».",
      ],
      ar: [
        "افتح «الإعدادات» ثم «الأمان».",
        "في «كلمة المرور» اضغط «تغيير كلمة المرور»، ويصلك رابط لتعيين كلمة جديدة.",
        "إذا ظننت أن شخصًا آخر سجّل الدخول، فاضغط «تسجيل الخروج من كل الأجهزة».",
      ],
    },
    to: "/settings?tab=security",
    shot: "security",
    words: "security safe password two step 2fa hacked sign out devices امان امن باسورد كلمة السر خطوتين اتهكر تسجيل خروج اجهزة اامن",
  },
  {
    id: "appearance",
    topic: "settings",
    question: { en: "How do I change the language or use dark mode?", ar: "كيف أغيّر اللغة أو أستخدم الوضع الداكن؟" },
    steps: {
      en: ["Open «Settings», then «Language and look».", "Choose «عربي» or «English».", "Choose «Light», «Dark» or «Black»."],
      ar: ["افتح «الإعدادات» ثم «اللغة والشكل».", "اختر «عربي» أو «English».", "اختر «فاتح» أو «داكن» أو «أسود»."],
    },
    to: "/settings?tab=appearance",
    shot: "appearance",
    words: "language arabic english dark mode light theme night لغة عربي انجليزي دارك غامق فاتح ليلي اخلي الشكل",
  },
  {
    id: "notifications",
    topic: "settings",
    question: { en: "How do I choose which notifications I get?", ar: "كيف أختار الإشعارات التي تصلني؟" },
    steps: {
      en: ["Open «Settings», then «Notifications».", "In «My notifications», choose what reaches you, and where."],
      ar: ["افتح «الإعدادات» ثم «الإشعارات».", "في «إشعاراتي» اختر ما يصلك، وأين يصلك."],
    },
    to: "/settings?tab=notifications",
    shot: "notifications",
    words: "notification notifications alert alerts email sound new order اشعار اشعارات تنبيه تنبيهات صوت اوردر جديد توصلني",
  },
  {
    id: "activity",
    topic: "settings",
    question: { en: "Who changed what in my store?", ar: "من عدّل ماذا في متجري؟" },
    steps: {
      en: ["Open «Settings», then «Activity log».", "Every change is there, with who made it and when.", "«Filters» and «Last 7 days» narrow it; open one to see its details."],
      ar: ["افتح «الإعدادات» ثم «سجل النشاط».", "كل تعديل مسجل: من أجراه ومتى.", "تضيّق «الفلاتر» و«آخر 7 أيام» القائمة؛ وافتح أي سطر لترى تفاصيله."],
    },
    to: "/activity",
    shot: "activity",
    words: "activity log history audit who changed deleted سجل النشاط مين عدل مين مسح تاريخ التعديلات المتجر",
  },
  {
    id: "developers",
    topic: "settings",
    question: { en: "Where are the API keys and webhooks?", ar: "أين مفاتيح الـ API والـ webhooks؟" },
    steps: {
      en: ["Open «Settings», then «For developers».", "«New API key» makes a key; «Add endpoint» sends your store's events to a link.", "«API reference» explains every call."],
      ar: ["افتح «الإعدادات» ثم «للمطوّرين».", "ينشئ «مفتاح جديد» مفتاحًا، ويرسل «إضافة رابط» أحداث متجرك إلى رابط.", "يشرح «توثيق الـ API» كل استدعاء."],
    },
    to: "/settings?tab=developers",
    shot: "developers",
    words: "api key keys webhook webhooks developer integration token مفتاح مفاتيح ويب هوك مطور ربط برمجة",
  },
  // --- more account and support ----------------------------------------------
  {
    id: "suggestions",
    topic: "account",
    question: { en: "I want to suggest a feature", ar: "أريد اقتراح ميزة" },
    steps: {
      en: ["Open «Contact support», then «Suggest a feature».", "Write its title and what it should do.", "Press «Send suggestion»: «Your suggestions» shows where it stands."],
      ar: ["افتح «تواصل مع الدعم» ثم «اقترح ميزة».", "اكتب عنوانها وما ينبغي أن تفعله.", "اضغط «إرسال الاقتراح»، وتعرض «اقتراحاتك» أين وصل."],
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
      ar: ["افتح «تواصل مع الدعم» ثم «الخدمات».", "تجد هناك الخدمات التي يقدمها فريق زيموس وشركاؤه، مع أسعارها.", "اختر خدمة لتطلبها."],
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
