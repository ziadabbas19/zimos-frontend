import type { Locale } from "@/i18n/LocaleContext";

/**
 * What the help assistant (HelpChat.tsx) knows: the merchant's common
 * questions, each answered with the steps, a picture of the page with the
 * button to press marked (public/help/<locale>/<shot>.webp), and the page
 * itself. It is written here, not asked of an AI: every answer is one we
 * checked against the screens, and it costs nothing to ask.
 *
 * The pictures are of the dashboard as it is; when a screen changes, take its
 * picture again under the same name.
 */

type Text = Record<Locale, string>;

export type HelpTopicId = "products" | "orders" | "store" | "funnels" | "offers" | "shipping" | "customers" | "analytics" | "account";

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
}

export const HELP_TOPICS: readonly HelpTopic[] = [
  { id: "products", label: { en: "Products", ar: "المنتجات" } },
  { id: "orders", label: { en: "Orders", ar: "الأوردرات" } },
  { id: "store", label: { en: "Store design", ar: "شكل المتجر" } },
  { id: "funnels", label: { en: "Funnels", ar: "مسارات البيع" } },
  { id: "offers", label: { en: "Offers & discounts", ar: "العروض والخصومات" } },
  { id: "shipping", label: { en: "Shipping & payments", ar: "الشحن والدفع" } },
  { id: "customers", label: { en: "Customers", ar: "العملاء" } },
  { id: "analytics", label: { en: "Sales & numbers", ar: "المبيعات والأرقام" } },
  { id: "account", label: { en: "Team, plan & support", ar: "الفريق والخطة والدعم" } },
];

export const HELP_QUESTIONS: readonly HelpQuestion[] = [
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
        "From «Products», press «Manage collections».",
        "Press «New collection», name it, and choose its products.",
        "Drag a collection to change its place; the store's menus show them in this order.",
      ],
      ar: [
        "من «المنتجات» دوس «إدارة المجموعات».",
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
];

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

/**
 * The questions a typed one most likely means, best first. A word counts more
 * in the question itself than among its other ways of asking; a word of four
 * letters or more also counts when it is the start of one (منتج / منتجات).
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
    for (const word of words) {
      const hit = (list: string[]) => list.some((w) => w === word || (word.length >= 4 && (w.startsWith(word) || word.startsWith(w)) && w.length >= 3));
      if (hit(title)) score += 2;
      else if (hit(extra)) score += 1.5;
    }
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
