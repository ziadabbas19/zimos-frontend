import type { AssistantAnswer } from "@store-builder/api-client";
import { textIn, type Locale } from "@/i18n/LocaleContext";
import { ANALYTICS_BOARD_ENABLED, BLOG_ENABLED, CUSTOM_DOMAINS_ENABLED, DELIVERY_ODDS_ENABLED, GIFT_CARDS_ENABLED, HTML_BLOCKS_ENABLED, LOYALTY_ENABLED, MCP_ENABLED, PAYMENT_DISPUTES_ENABLED, POS_ENABLED, STOCK_HISTORY_ENABLED, STORE_COPIES_ENABLED } from "@/lib/features";
import { replyInApps } from "./appsHelp";
import { foldText, type HelpTopicId } from "./helpTopics";

/**
 * What the help assistant says when the question is not "how do I…": what a
 * word or a number on the screen means, why something looks as it does, what
 * to do when something seems wrong, and how to sell more. helpTopics.ts holds
 * the steps, helpSmallTalk.ts the greetings; this holds the short answers
 * around them, so a merchant who asks in their own words
 * gets one without an AI: every answer here was checked against the screens and
 * costs nothing to ask.
 *
 * An answer is one to three sentences, kind and plain. Where steps exist, it
 * names their guide (`guide`) and they follow under it. `words` are the other
 * ways merchants ask, in both languages, in Egyptian Arabic and in Arabic
 * written in Latin letters: what a typed question is matched against
 * (helpMatch.ts).
 */

type Text = Record<Locale, string>;

export interface HelpReply {
  id: string;
  /** "chat" is about the assistant itself; "selling" is advice, about no page. */
  topic: HelpTopicId | "chat" | "selling";
  /** The question as it is offered when the assistant is not sure which was meant. */
  question: Text;
  answer: Text;
  /** The page the answer is about, opened by "Open the page". */
  to?: string;
  /** A guide of helpTopics.ts whose steps follow the answer. */
  guide?: string;
  words: string;
  /** False while what it is about is switched off (lib/features): it is not answered then. */
  when?: boolean;
}

export const ALL_HELP_REPLIES: readonly HelpReply[] = [
  // ── A conversation ──────────────────────────────────────────────────────
  {
    id: "human",
    topic: "chat",
    question: { en: "I want to talk to a person", ar: "أريد التحدث مع شخص" },
    answer: {
      en: "Of course. The Zimos team answers from «Contact support»: write what happened and they will get back to you.",
      ar: "بالتأكيد. فريق زيموس يرد من «تواصل مع الدعم»: اكتب ما حدث وسيتواصلون معك.",
    },
    to: "/support",
    guide: "support",
    words: "human person agent real person talk to someone call you phone number عايز اكلم حد عايز اكلم بني ادم انسان موظف خدمه العملاء رقمكم رقم الدعم اكلمكم كلمني تليفون",
  },
  {
    id: "not-understood",
    topic: "chat",
    question: { en: "You didn't understand me", ar: "لم تفهمني" },
    answer: {
      en: "Sorry about that. Try naming the page or the thing it is about, like \"orders\", \"shipping price\" or \"discount code\", and I'll find it.",
      ar: "آسف على ذلك. جرّب أن تذكر الصفحة أو الشيء الذي تسأل عنه، مثل «الطلبات» أو «سعر الشحن» أو «كود خصم»، وسأجده لك.",
    },
    words: "you didn't understand wrong answer not what i asked useless مش فاهم مفهمتش مش ده مش دا غلط مش ده قصدي انت مش فاهمني زهقت",
  },

  // ── Orders: what the words mean ─────────────────────────────────────────
  {
    id: "order-stages",
    topic: "orders",
    question: { en: "What does each order status mean?", ar: "ماذا تعني كل حالة للطلب؟" },
    answer: {
      en: "«New» waits for your call. «Follow up» is a call to try again. «Ready to ship» is confirmed and waits for a courier. «Shipped» and «Out for delivery» are on the way. Then it ends as «Delivered», «Returned» or «Cancelled».",
      ar: "«جديد» ينتظر مكالمتك. «للمتابعة» مكالمة تحتاج محاولة أخرى. «جاهز للشحن» تم تأكيده وينتظر شركة الشحن. «تم الشحن» و«خرج للتوصيل» في الطريق. ثم ينتهي «تم التسليم» أو «مرتجع» أو «ملغي».",
    },
    to: "/orders",
    words: "status statuses stage stages order status meaning حاله حالات الطلب يعني ايه جديد للمتابعه جاهز للشحن تم الشحن خرج للتوصيل ملغي مرتجع الحالات معناها",
  },
  {
    id: "follow-up",
    topic: "orders",
    question: { en: "What does «Follow up» mean on an order?", ar: "ماذا تعني «للمتابعة» على الطلب؟" },
    answer: {
      en: "The customer was called but not confirmed yet: they did not answer, or asked you to call later. It stays in the confirmation queue until you reach them.",
      ar: "تم الاتصال بالعميل لكن الطلب لم يتأكد بعد: لم يرد، أو طلب أن تتصل لاحقًا. يبقى في قائمة التأكيد حتى تصل إليه.",
    },
    to: "/confirmation-queue",
    guide: "confirm-order",
    words: "follow up postponed unreachable no answer didn't answer للمتابعه عميل مش بيرد العميل مش بيرد متابعه مأجل مؤجل مردش مبيردش مش بيرد مقفول التليفون اتصل تاني",
  },
  {
    id: "awaiting-payment",
    topic: "orders",
    question: { en: "Why is an order «Awaiting payment»?", ar: "لماذا الطلب «في انتظار الدفع»؟" },
    answer: {
      en: "The customer chose to pay online and has not finished paying. It moves on by itself once the payment comes through; if it never does, it is not counted as a sale.",
      ar: "اختار العميل الدفع أونلاين ولم يُكمل الدفع بعد. يتحرك وحده عند وصول الدفع، وإن لم يصل فلا يُحسب بيعًا.",
    },
    to: "/orders",
    words: "awaiting payment unpaid not paid pending payment في انتظار الدفع مدفعش مش مدفوع الدفع معلق مستني الدفع",
  },
  {
    id: "delivery-failed",
    topic: "orders",
    question: { en: "What do I do with «Delivery failed»?", ar: "ماذا أفعل مع «فشل التوصيل»؟" },
    answer: {
      en: "The courier could not hand it over. Call the customer soon: many take it on a second try. If they refuse, it comes back to you as «Returned».",
      ar: "لم يستطع المندوب تسليمه. اتصل بالعميل سريعًا، فكثيرون يستلمون في المحاولة الثانية. إن رفض فسيعود إليك «مرتجع».",
    },
    to: "/orders",
    words: "delivery failed courier failed refused فشل التوصيل المندوب ملقاش العميل رفض الاستلام مستلمش رجع الاوردر",
  },
  {
    id: "cancel-order",
    topic: "orders",
    question: { en: "How do I cancel an order?", ar: "كيف ألغي طلبًا؟" },
    answer: {
      en: "Open the order and change its status to «Cancelled», or reject it from the confirmation queue. Its pieces go back to your stock.",
      ar: "افتح الطلب وغيّر حالته إلى «ملغي»، أو ارفضه من قائمة التأكيد. ترجع قطعه إلى مخزونك.",
    },
    to: "/orders",
    words: "cancel order delete order remove order الغي الغاء امسح اوردر احذف طلب الغاء الطلب كنسل cancel",
  },
  {
    id: "edit-order",
    topic: "orders",
    question: { en: "Can I change an order after it was placed?", ar: "هل أستطيع تعديل طلب بعد وصوله؟" },
    answer: {
      en: "Yes, before it ships: open the order to change the products, the quantities, the address or the shipping price. Once it is with the courier, change it with them.",
      ar: "نعم، قبل شحنه: افتح الطلب لتغيير المنتجات أو الكميات أو العنوان أو سعر الشحن. بعد تسليمه لشركة الشحن، يتم التعديل معهم.",
    },
    to: "/orders",
    words: "edit order change order change address change quantity عدل الاوردر اعدل الطلب اغير العنوان اغير الكميه ازود منتج اشيل منتج",
  },
  {
    id: "delivery-chance",
    topic: "orders",
    question: { en: "What is the «Delivery chance» on an order?", ar: "ما «فرصة التوصيل» على الطلب؟" },
    answer: {
      en: "How likely the order is to be received, from this phone's closed orders on every store and before Zimos: green high, amber medium, red low. A new number gets the store's rate in its governorate. Call the red ones first.",
      ar: "مدى احتمال أن يُستلم الطلب، محسوبًا من طلبات هذا الرقم المغلقة في كل المتاجر وقبل Zimos: الأخضر عالٍ، والبرتقالي متوسط، والأحمر ضعيف. الرقم الجديد يأخذ نسبة توصيل متجرك في محافظته. ابدأ بالاتصال بالأحمر.",
    },
    to: "/orders",
    when: DELIVERY_ODDS_ENABLED,
    words: "delivery chance delivery odds percentage risk will he receive فرصه التوصيل نسبه التوصيل النسبه اللي جنب الاوردر هيستلم احتمال الاستلام العميل ده بيستلم الاحمر الاخضر",
  },
  {
    id: "risk-flag",
    topic: "orders",
    question: { en: "Why is an order marked «High risk»?", ar: "لماذا الطلب عليه «خطورة عالية»؟" },
    answer: {
      en: "A fraud check caught something: a blocked phone, a repeat order, too many orders today, or a number that often refuses. Open the order to see which, and call before you ship.",
      ar: "التقطت إحدى قواعد الحماية شيئًا: رقم محظور، أو طلب مكرر، أو طلبات كثيرة اليوم، أو رقم يرفض كثيرًا. افتح الطلب لترى السبب، واتصل قبل الشحن.",
    },
    to: "/fraud",
    guide: "fraud",
    words: "high risk flagged fraud suspicious fake order خطوره عاليه خطر مشبوه وهمي فيك اوردر فيك نصاب",
  },
  {
    id: "duplicate-order",
    topic: "orders",
    question: { en: "A customer ordered twice by mistake", ar: "العميل طلب مرتين بالخطأ" },
    answer: {
      en: "Zimos marks a likely repeat as «Possible duplicate order». Confirm one with the customer and cancel the other from its page.",
      ar: "يعلّم Zimos الطلب المكرر غالبًا بـ«طلب مكرر محتمل». أكّد واحدًا مع العميل وألغِ الآخر من صفحته.",
    },
    to: "/orders",
    words: "duplicate twice double order same order طلب مرتين اتنين اوردر متكرر مكرر نفس الاوردر",
  },
  {
    id: "orders-missing",
    topic: "orders",
    question: { en: "I don't see a new order", ar: "لا أرى طلبًا جديدًا" },
    answer: {
      en: "Check the tab and the filters over the list: «All» with no filter shows every order. A paid-online order waits in «Awaiting payment» until the payment arrives, and an order the customer did not finish is in «Lost orders».",
      ar: "راجع التبويب والفلاتر فوق القائمة: «الكل» بدون فلتر يعرض كل الطلبات. الطلب المدفوع أونلاين ينتظر في «في انتظار الدفع» حتى يصل الدفع، والطلب الذي لم يُكمله العميل في «الطلبات المفقودة».",
    },
    to: "/orders",
    words: "order not showing missing order can't find order no orders where is the order الاوردر مش ظاهر مش لاقي الاوردر الطلب اختفى مفيش طلبات مش بيوصلني اوردرات",
  },
  {
    id: "print-invoice",
    topic: "orders",
    question: { en: "How do I print an invoice or a shipping label?", ar: "كيف أطبع فاتورة أو بوليصة؟" },
    answer: {
      en: "Tick the orders in the list and print their waybills or invoices together, up to 200 at once. One order's page has «Download waybill».",
      ar: "حدد الطلبات في القائمة واطبع بوالصها أو فواتيرها معًا، حتى 200 طلب في المرة. وفي صفحة الطلب الواحد «تحميل بوليصة الشحن».",
    },
    to: "/orders",
    words: "print invoice label waybill receipt اطبع فاتوره بوليصه ايصال طباعه بوليصة الشحن",
  },
  {
    id: "export-orders",
    topic: "orders",
    question: { en: "How do I export my orders to Excel?", ar: "كيف أصدّر طلباتي إلى إكسل؟" },
    answer: {
      en: "On «Orders», open «Tools» at the top and choose the export: it takes the filters you have on.",
      ar: "في «الطلبات» افتح «أدوات» بالأعلى واختر التصدير: يأخذ الفلاتر المفعّلة.",
    },
    to: "/orders",
    words: "export excel csv sheet download orders اصدر اكسيل اكسل شيت نزل الطلبات تصدير",
  },

  // ── The numbers ─────────────────────────────────────────────────────────
  {
    id: "confirmation-rate",
    topic: "analytics",
    question: { en: "How is the confirmation rate counted?", ar: "كيف تُحسب نسبة التأكيد؟" },
    answer: {
      en: "Of the cash-on-delivery orders that were decided, the share you confirmed: confirmed ÷ (confirmed + cancelled). Orders still waiting for a call are not counted yet.",
      ar: "من طلبات الدفع عند الاستلام التي حُسم أمرها، النسبة التي أكدتها: المؤكد ÷ (المؤكد + الملغي). الطلبات التي ما زالت تنتظر المكالمة لا تُحسب بعد.",
    },
    to: "/analytics",
    words: "confirmation rate confirm rate how calculated نسبه التاكيد بتتحسب ازاي معدل التاكيد التأكيد كام",
  },
  {
    id: "delivery-rate",
    topic: "analytics",
    question: { en: "How is the delivery rate counted?", ar: "كيف تُحسب نسبة التسليم؟" },
    answer: {
      en: "Of the orders that reached an end, the share the customer received: delivered ÷ (delivered + returned). Orders still on the way wait until they end.",
      ar: "من الطلبات التي وصلت إلى نهايتها، النسبة التي استلمها العميل: المُسلَّم ÷ (المُسلَّم + المرتجع). الطلبات التي ما زالت في الطريق تنتظر حتى تنتهي.",
    },
    to: "/analytics",
    words: "delivery rate delivered rate how calculated نسبه التسليم نسبه التوصيل بتتحسب ازاي معدل التسليم الاستلام",
  },
  {
    id: "low-delivery",
    topic: "analytics",
    question: { en: "My delivery rate is low, what do I do?", ar: "نسبة التسليم عندي ضعيفة، ماذا أفعل؟" },
    answer: {
      en: "Call every order before shipping and start with the low delivery chances; turn on the fraud rules for numbers that often refuse; and look at «Delivery» in Analytics to see which governorate or courier returns most.",
      ar: "اتصل بكل طلب قبل الشحن وابدأ بأضعف فرص التوصيل، وفعّل قواعد الحماية للأرقام التي ترفض كثيرًا، وانظر «التوصيل» في التحليلات لتعرف أي محافظة أو شركة شحن ترجع أكثر.",
    },
    to: "/analytics",
    words: "low delivery many returns returns high improve delivery نسبه التسليم قليله واطيه ضعيفه المرتجع كتير مرتجعات كتير ازاي اقلل المرتجع ازود التسليم",
  },
  {
    id: "low-sales",
    topic: "analytics",
    question: { en: "My sales are down, what should I check?", ar: "مبيعاتي قلّت، ماذا أراجع؟" },
    answer: {
      en: "Compare with the period before in Analytics: fewer visits points to the ads, the same visits with fewer orders points to the product page or the price. «Lost orders» shows who started and stopped: a call brings many back.",
      ar: "قارن بالفترة السابقة في التحليلات: زيارات أقل تعني الإعلانات، ونفس الزيارات بطلبات أقل تعني صفحة المنتج أو السعر. «الطلبات المفقودة» تُظهر من بدأ وتوقف، والاتصال يعيد كثيرين منهم.",
    },
    to: "/analytics",
    words: "sales down low sales no sales sales dropped why no orders المبيعات قلت البيع واقف مفيش بيع الطلبات قلت ليه مش ببيع السيلز وقعت",
  },
  {
    id: "conversion-rate",
    topic: "analytics",
    question: { en: "What is the conversion rate?", ar: "ما معدل التحويل؟" },
    answer: {
      en: "Of the visits to your store, the share that ended in an order. If it is low, the product page, the price or the shipping cost is usually what stops them.",
      ar: "من زيارات متجرك، النسبة التي انتهت بطلب. إن كان منخفضًا فغالبًا صفحة المنتج أو السعر أو تكلفة الشحن هي ما يوقفهم.",
    },
    to: "/analytics",
    words: "conversion rate cr conversions معدل التحويل نسبه التحويل الكونفرجن كونفيرجن",
  },
  {
    id: "aov",
    topic: "analytics",
    question: { en: "What is the average order value?", ar: "ما متوسط قيمة الطلب؟" },
    answer: {
      en: "Your sales divided by the number of orders. Bundles, an offer after the purchase and a free-shipping threshold are the usual ways to raise it.",
      ar: "مبيعاتك مقسومة على عدد الطلبات. الباقات، والعرض بعد الشراء، وحد الشحن المجاني هي الطرق المعتادة لرفعه.",
    },
    to: "/analytics",
    guide: "offers",
    words: "average order value aov basket size متوسط قيمه الطلب متوسط الاوردر قيمه السله ازود قيمه الاوردر",
  },
  {
    id: "numbers-differ",
    topic: "analytics",
    question: { en: "Why do two pages show different numbers?", ar: "لماذا تختلف الأرقام بين صفحتين؟" },
    answer: {
      en: "Usually the period: Home and Analytics show the dates chosen at the top, while the Orders page counts every order. Check the period first, then whether a funnel or a filter is chosen.",
      ar: "غالبًا بسبب الفترة: الرئيسية والتحليلات تعرض التاريخ المختار بالأعلى، أما صفحة الطلبات فتحسب كل الطلبات. راجع الفترة أولًا، ثم هل هناك مسار بيع أو فلتر مختار.",
    },
    to: "/analytics",
    words: "numbers different not matching mismatch wrong numbers الارقام مختلفه مش مظبوطه الارقام غلط مش زي بعض ليه الرقم ده مختلف",
  },
  {
    id: "more-tools",
    topic: "analytics",
    question: { en: "Where are full screen, targets and notes in Analytics?", ar: "أين ملء الشاشة والأهداف والملاحظات في التحليلات؟" },
    answer: {
      en: "Behind «More tools» over the board, beside «Customize». Once you open it, it stays open for you.",
      ar: "خلف «أدوات أكثر» فوق اللوحة، بجانب «تخصيص». حين تفتحه يبقى مفتوحًا لك.",
    },
    to: "/analytics",
    when: ANALYTICS_BOARD_ENABLED,
    words: "full screen targets goals notes currency auto refresh more tools ملء الشاشه الاهداف الملاحظات العمله تحديث تلقائي ادوات اكثر",
  },
  {
    id: "best-sellers",
    topic: "analytics",
    question: { en: "Which products sell the most?", ar: "ما أكثر المنتجات مبيعًا؟" },
    answer: {
      en: "Home shows the top sellers for the chosen period, and the «Products» tab of Analytics shows every product with its sales, returns and stock.",
      ar: "الرئيسية تعرض الأكثر مبيعًا للفترة المختارة، وتبويب «المنتجات» في التحليلات يعرض كل منتج بمبيعاته ومرتجعاته ومخزونه.",
    },
    to: "/analytics",
    words: "best sellers top products most sold best product اكتر منتج بيبيع الاكثر مبيعا اكتر حاجه بتتباع المنتج الكسبان",
  },

  // ── Products and stock ──────────────────────────────────────────────────
  {
    id: "out-of-stock",
    topic: "products",
    question: { en: "What happens when a product runs out?", ar: "ماذا يحدث عندما ينفد منتج؟" },
    answer: {
      en: "It shows as out of stock in your store and cannot be ordered. Raise its stock from the product's page and it is back on sale at once.",
      ar: "يظهر في متجرك أنه نفد ولا يمكن طلبه. ارفع مخزونه من صفحة المنتج فيعود للبيع فورًا.",
    },
    to: "/catalog",
    words: "out of stock sold out zero stock no stock نفد خلص المخزون خلصان مفيش مخزون صفر",
  },
  {
    id: "stock-history",
    topic: "products",
    question: { en: "Where do I see what changed a product's stock?", ar: "أين أرى ما غيّر مخزون منتج؟" },
    answer: {
      en: "Open the product: «Stock history» lists every movement, with the order or the person behind it.",
      ar: "افتح المنتج: «سجل المخزون» يعرض كل حركة، ومعها الطلب أو الشخص الذي قام بها.",
    },
    to: "/catalog",
    when: STOCK_HISTORY_ENABLED,
    words: "stock history inventory log who changed stock stock movement سجل المخزون حركه المخزون مين غير المخزون المخزون نقص ليه",
  },
  {
    id: "product-hidden",
    topic: "products",
    question: { en: "My product doesn't show in the store", ar: "المنتج لا يظهر في المتجر" },
    answer: {
      en: "A product shows only while its status is «Active»: a «Draft» or an archived one stays hidden. Open it and set it to «Active».",
      ar: "يظهر المنتج فقط عندما تكون حالته «نشط»: المسودة أو المؤرشف يبقى مخفيًا. افتحه واجعل حالته «نشط».",
    },
    to: "/catalog",
    guide: "add-product",
    words: "product not showing hidden product not visible can't see product المنتج مش ظاهر مش باين مختفي مش لاقيه في المتجر",
  },
  {
    id: "no-weight",
    topic: "products",
    question: { en: "What does «No weight» on a product mean?", ar: "ماذا تعني «بدون وزن» على المنتج؟" },
    answer: {
      en: "One of its variants has no weight, so shipping uses your default item weight for it. Add the weight in the product if your shipping price depends on it.",
      ar: "أحد متغيراته بلا وزن، فيستخدم الشحن الوزن الافتراضي له. أضف الوزن في المنتج إن كان سعر الشحن عندك يعتمد عليه.",
    },
    to: "/catalog",
    words: "no weight weight missing بدون وزن الوزن ناقص مفيش وزن",
  },
  {
    id: "product-price-discount",
    topic: "products",
    question: { en: "How do I show a price before and after discount?", ar: "كيف أعرض السعر قبل الخصم وبعده؟" },
    answer: {
      en: "In the product, write the old price in «Compare-at price» and the new one in «Price»: the store crosses out the old one.",
      ar: "في المنتج، اكتب السعر القديم في «السعر قبل الخصم» والجديد في «السعر»: المتجر يشطب القديم.",
    },
    to: "/catalog",
    words: "compare at price old price sale price strike price السعر قبل الخصم السعر القديم سعر مشطوب عرض على المنتج",
  },

  // ── Store and site ──────────────────────────────────────────────────────
  {
    id: "store-link",
    topic: "store",
    question: { en: "Where is my store's link?", ar: "أين رابط متجري؟" },
    answer: {
      en: "At the top of every page: press «View store» to open it, or the copy button beside it to share its link.",
      ar: "أعلى كل صفحة: اضغط «عرض المتجر» لفتحه، أو زر النسخ بجانبه لمشاركة رابطه.",
    },
    to: "/",
    words: "store link my link url website address share store لينك المتجر رابط المتجر لينك الموقع عنوان الموقع ابعت المتجر",
  },
  {
    id: "store-not-opening",
    topic: "store",
    question: { en: "My store doesn't open", ar: "متجري لا يفتح" },
    answer: {
      en: "Open it from the link at the top of the dashboard. If your own domain was just connected, it can take a few hours; if it still does not open, tell support what you see.",
      ar: "افتحه من الرابط أعلى لوحة التحكم. إن كنت ربطت دومينك الخاص للتو فقد يستغرق بضع ساعات، وإن ظل لا يفتح فأخبر الدعم بما يظهر لك.",
    },
    to: "/support",
    words: "store not opening site down website not working error الموقع مش بيفتح المتجر واقع الموقع مش شغال ايرور",
  },
  {
    id: "settings-vs-site",
    topic: "settings",
    question: { en: "What's the difference between Settings and Site settings?", ar: "ما الفرق بين الإعدادات وإعدادات الموقع؟" },
    answer: {
      en: "«Settings» is your store as a business: its name, logo and colours, messages, team and plan. «Site settings» is what shoppers see: pages, the cart, the order form, the thank-you page, SEO and languages.",
      ar: "«الإعدادات» متجرك كنشاط: الاسم والشعار والألوان، والرسائل، والفريق، والخطة. «إعدادات الموقع» ما يراه المشترون: الصفحات، والسلة، ونموذج الشراء، وصفحة الشكر، وSEO، واللغات.",
    },
    to: "/settings",
    words: "settings site settings difference store settings الاعدادات اعدادات الموقع اعدادات المتجر الفرق بينهم فين الاعدادات",
  },
  {
    id: "checkout-form",
    topic: "store",
    question: { en: "How do I change the fields of the order form?", ar: "كيف أغيّر خانات نموذج الطلب؟" },
    answer: {
      en: "In «Site settings», open «Checkout form»: choose which fields show, which are required, and their order.",
      ar: "في «إعدادات الموقع» افتح «نموذج الشراء»: اختر الخانات التي تظهر، والمطلوب منها، وترتيبها.",
    },
    to: "/store-settings",
    words: "checkout form order form fields remove email required field نموذج الشراء الفورم خانات الفورم اشيل الايميل خانه مطلوبه",
  },
  {
    id: "thank-you-page",
    topic: "store",
    question: { en: "Can I change the page after the order?", ar: "هل أستطيع تغيير صفحة ما بعد الطلب؟" },
    answer: {
      en: "Yes: «Thank-you page» in «Site settings». You can also show an offer there, from «Offers».",
      ar: "نعم: «صفحة الشكر» في «إعدادات الموقع». ويمكنك أيضًا عرض عرض هناك من «العروض».",
    },
    to: "/store-settings",
    words: "thank you page after order confirmation page صفحه الشكر بعد الطلب صفحه التأكيد",
  },

  // ── Funnels and offers ──────────────────────────────────────────────────
  {
    id: "funnel-vs-store",
    topic: "funnels",
    question: { en: "Should I sell from a funnel or from the store?", ar: "هل أبيع من مسار بيع أم من المتجر؟" },
    answer: {
      en: "A funnel suits one product pushed by ads: one page, one goal, fewer ways out. The store suits many products and returning customers. Many merchants run both.",
      ar: "مسار البيع يناسب منتجًا واحدًا بإعلانات: صفحة واحدة وهدف واحد ومخارج أقل. والمتجر يناسب منتجات كثيرة وعملاء يعودون. وكثير من التجار يستخدمون الاثنين.",
    },
    to: "/funnels",
    guide: "funnels",
    words: "funnel or store landing page vs store which better فانل ولا متجر لاندينج بيدج احسن الفرق بين المتجر والفانل ايه الفانل احسن",
  },
  {
    id: "upsell",
    topic: "offers",
    question: { en: "How do I offer something extra after the order?", ar: "كيف أعرض شيئًا إضافيًا بعد الطلب؟" },
    answer: {
      en: "From «Offers», open «Post-purchase offer»: the customer adds it with one press on the thank-you page, to the same order.",
      ar: "من «العروض» افتح «عرض بعد الشراء»: يضيفه العميل بضغطة واحدة في صفحة الشكر، إلى نفس الطلب.",
    },
    to: "/offers",
    guide: "offers",
    words: "upsell one click upsell post purchase offer cross sell after order ابسيل عرض بعد الشراء اضافه للطلب بعد ما يطلب",
  },
  {
    id: "free-shipping",
    topic: "offers",
    question: { en: "How do I give free shipping above an amount?", ar: "كيف أجعل الشحن مجانيًا فوق مبلغ معين؟" },
    answer: {
      en: "In «Shipping & Tax» under Settings, write the amount in «Free shipping from»: the cart shows the customer how much is left.",
      ar: "في «الشحن والضرائب» ضمن الإعدادات اكتب المبلغ في «الشحن مجاني ابتداءً من»، وتعرض السلة للعميل المتبقي.",
    },
    to: "/shipping",
    words: "free shipping minimum order threshold شحن مجاني شحن ببلاش فري شيبنج الحد الادنى للطلب",
  },
  {
    id: "exit-popup",
    topic: "offers",
    question: { en: "Can I stop a visitor who is leaving?", ar: "هل أستطيع إيقاف زائر يغادر؟" },
    answer: {
      en: "Yes: «Exit popup» in «Offers» shows a last coupon to a visitor about to leave.",
      ar: "نعم: «نافذة الخروج» في «العروض» تعرض كوبونًا أخيرًا لزائر على وشك المغادرة.",
    },
    to: "/offers",
    words: "exit popup exit intent leaving visitor popup نافذه الخروج بوب اب الزائر اللي خارج",
  },

  // ── Shipping and money ──────────────────────────────────────────────────
  {
    id: "courier",
    topic: "shipping",
    question: { en: "How do I connect a shipping company?", ar: "كيف أربط شركة شحن؟" },
    answer: {
      en: "In «Shipping & Tax» under Settings, connect your account in «Couriers»; then a confirmed order can be booked with them from its page.",
      ar: "في «الشحن والضرائب» ضمن الإعدادات اربط حسابك في «شركات الشحن»، وبعدها يمكن حجز الطلب المؤكد معهم من صفحته.",
    },
    to: "/shipping",
    guide: "shipping",
    words: "courier shipping company bosta mylerz j&t connect courier book shipment شركه شحن بوسطه مايلرز اربط الشحن احجز شحنه مندوب",
  },
  {
    id: "cod",
    topic: "shipping",
    question: { en: "How does cash on delivery work?", ar: "كيف يعمل الدفع عند الاستلام؟" },
    answer: {
      en: "The courier collects the money from the customer and transfers it to you later. «COD settlements» under Orders shows what each courier holds and what they paid.",
      ar: "يحصّل المندوب المبلغ من العميل ويحوّله إليك لاحقًا. «تحصيل الشحن» ضمن الطلبات يعرض ما مع كل شركة شحن وما دفعته.",
    },
    to: "/settlements",
    guide: "settlements",
    words: "cash on delivery cod collect money courier money الدفع عند الاستلام كاش فلوس المندوب الفلوس فين التحصيل",
  },

  // ── Customers ───────────────────────────────────────────────────────────
  {
    id: "customer-record",
    topic: "customers",
    question: { en: "How do I know if a customer is good?", ar: "كيف أعرف إن كان العميل جيدًا؟" },
    answer: {
      en: "Open them from «Customers»: their orders, what they spent and how many parcels they received. Under each order, «Received · Returned · Cancelled» shows the same at a glance.",
      ar: "افتحه من «العملاء»: طلباته وما أنفقه وكم شحنة استلم. وتحت كل طلب يظهر «استلم · أرجع · ألغى» بنظرة واحدة.",
    },
    to: "/customers",
    guide: "customers",
    words: "good customer customer history customer record trust customer العميل كويس تاريخ العميل سجل العميل اثق في العميل بيستلم ولا لا",
  },
  {
    id: "block-customer",
    topic: "customers",
    question: { en: "How do I block a customer?", ar: "كيف أحظر عميلًا؟" },
    answer: {
      en: "In «Fraud protection», open «Blocked» and add their phone or address: their next orders are stopped for review.",
      ar: "في «الحماية من الاحتيال» افتح «المحظورون» وأضف رقمه أو عنوانه: تتوقف طلباته القادمة للمراجعة.",
    },
    to: "/fraud",
    guide: "fraud",
    words: "block customer ban phone blacklist احظر بلوك العميل امنع رقم بلاك ليست",
  },

  {
    id: "ai-assistant",
    topic: "settings",
    question: { en: "Can I connect Claude or ChatGPT to my store?", ar: "هل أستطيع ربط Claude أو ChatGPT بمتجري؟" },
    answer: {
      en: "Yes. In Settings, open «API keys and webhooks»: copy the connection address under «AI assistants» into your assistant, press Connect, and choose what it may do. It never sees customers' details, and you can change what it may do or disconnect it there at any time.",
      ar: "نعم. في الإعدادات افتح «مفاتيح API وروابط الربط»: انسخ رابط الاتصال تحت «مساعدات الذكاء الاصطناعي» إلى المساعد، واضغط ربط، واختر المسموح له. لا يرى بيانات العملاء، ويمكنك تغيير المسموح له أو فصله من هناك في أي وقت.",
    },
    to: "/settings?tab=developers",
    when: MCP_ENABLED,
    words: "claude chatgpt gpt ai assistant connector mcp connect ai كلود شات جي بي تي شات جبت ذكاء اصطناعي مساعد اربط الذكاء الاصطناعي بالمتجر",
  },

  // ── Getting around ──────────────────────────────────────────────────────
  {
    id: "search",
    topic: "account",
    question: { en: "How do I find a page or an order quickly?", ar: "كيف أصل إلى صفحة أو طلب بسرعة؟" },
    answer: {
      en: "Press Ctrl K (⌘ K on a Mac), or the search at the top, and type: a page, a setting, an order number or a customer.",
      ar: "اضغط Ctrl K (أو ⌘ K على ماك)، أو البحث بالأعلى، واكتب: صفحة أو إعدادًا أو رقم طلب أو عميلًا.",
    },
    to: "/",
    words: "search find quickly shortcut ctrl k keyboard ابحث بحث اختصار اوصل بسرعه كيبورد",
  },
  {
    id: "home-numbers",
    topic: "account",
    question: { en: "How do I change the numbers on Home?", ar: "كيف أغيّر الأرقام في الرئيسية؟" },
    answer: {
      en: "Press the number's name on its card and choose another from the list: sales, orders, visits, net profit and more. Press the figure itself to see its days on the chart. Your choice is kept on this device.",
      ar: "اضغط اسم الرقم على بطاقته واختر غيره من القائمة: المبيعات والطلبات والزيارات وصافي الربح وغيرها. واضغط الرقم نفسه لترى أيامه على الرسم. ويُحفظ اختيارك على هذا الجهاز.",
    },
    to: "/",
    words: "home numbers cards change choose metric chart اغير الارقام الرئيسيه الكروت اختار رقم الرسم الصفحه الرئيسيه",
  },
  {
    id: "start-here",
    topic: "account",
    question: { en: "I'm new, where do I start?", ar: "أنا جديد، من أين أبدأ؟" },
    answer: {
      en: "Three steps: add your first product, set your shipping prices, then share your store's link. Home shows what is left to set up.",
      ar: "ثلاث خطوات: أضف أول منتج، واضبط أسعار الشحن، ثم شارك رابط متجرك. الرئيسية تعرض ما تبقى من الإعداد.",
    },
    to: "/",
    guide: "add-product",
    words: "new start begin first steps getting started beginner انا جديد ابدا منين اول خطوه ابدأ ازاي مبتدئ",
  },

  // ── Money with Zimos, and what else merchants ask ───────────────────────
  {
    id: "balance-empty",
    topic: "settings",
    question: { en: "What happens when my prepaid balance runs out?", ar: "ماذا يحدث عندما ينفد رصيدي؟" },
    answer: {
      en: "On the pay-per-order plan each order's fee comes from your prepaid balance. When it reaches its limit, new orders are refused until you top it up, from the «Usage» tab of your plan.",
      ar: "في خطة الدفع لكل طلب يُخصم رسم كل طلب من رصيدك المدفوع مسبقًا. وعندما يبلغ حده تُرفض الطلبات الجديدة حتى تشحنه، من تبويب الاستخدام في صفحة خطتك.",
    },
    to: "/subscription?tab=usage",
    words: "prepaid balance ran out top up recharge fee per order رصيد الرصيد خلص رصيدي نفد اشحن الرصيد رسوم الطلب رسم كل طلب عموله زيموس بتاخدوا كام",
  },
  {
    id: "change-plan",
    topic: "settings",
    question: { en: "How do I change or upgrade my plan?", ar: "كيف أغيّر خطتي أو أرقّيها؟" },
    answer: {
      en: "Open your plan's page and choose from the plans there. Before you agree, it shows what you pay and the day the new plan starts.",
      ar: "افتح صفحة خطتك واختر من الخطط المعروضة. وقبل أن توافق ستعرف كم تدفع ومتى تبدأ الخطة الجديدة.",
    },
    to: "/subscription?tab=plans",
    words: "upgrade plan change plan downgrade pricing subscription ارقي الخطه اغير الخطه اغير الباقه ترقيه الاشتراك باقه اعلي اسعار الخطط",
  },
  {
    id: "refund-payment",
    topic: "orders",
    question: { en: "How do I give a customer their money back?", ar: "كيف أعيد المال إلى عميل؟" },
    answer: {
      en: "Open the order: «Refund» is in its payments card. A payment made online goes back through the gateway; for cash or a transfer it records the money you handed back yourself.",
      ar: "افتح الطلب: ستجد الاسترداد في بطاقة المدفوعات. المدفوع أونلاين يرجع عبر بوابة الدفع، أما النقد أو التحويل فيُسجَّل فيه المبلغ الذي أعدته بنفسك.",
    },
    to: "/orders",
    words: "refund money back give back money pay back استرداد ارجع الفلوس ارجع فلوس العميل رد المبلغ اعيد المال ريفند",
  },
  {
    id: "disputes",
    topic: "orders",
    question: { en: "What is a dispute?", ar: "ما النزاع؟" },
    answer: {
      en: "A customer's bank taking a card payment back while it asks you why. Your payment provider runs it; record it here so its deadline stays in sight and its cost is counted.",
      ar: "هو أن يسترد بنك العميل دفعة بطاقة بينما يسألك عن السبب. تديره بوابة الدفع، وتسجيله هنا يُبقي موعد الرد أمامك ويحسب تكلفته.",
    },
    to: "/disputes",
    when: PAYMENT_DISPUTES_ENABLED,
    words: "dispute chargeback bank took money نزاع نزاعات اعتراض البنك سحب الفلوس تشارج باك",
  },
  {
    id: "several-pixels",
    topic: "marketing",
    question: { en: "Can I add more than one pixel?", ar: "هل أستطيع إضافة أكثر من بيكسل؟" },
    answer: {
      en: "Yes, even several on the same platform, up to 30 for the store. The same pixel can't be added twice, so an order is never counted twice.",
      ar: "نعم، حتى أكثر من واحد على المنصة نفسها، وبحد أقصى 30 للمتجر. ولا يُضاف البيكسل نفسه مرتين حتى لا يُحسب الطلب مرتين.",
    },
    to: "/marketing",
    guide: "pixels",
    words: "two pixels more than one pixel multiple pixels second pixel اكتر من بيكسل بيكسل تاني اتنين بيكسل كذا بيكسل",
  },
  {
    id: "undo-edit",
    topic: "store",
    question: { en: "I broke something in my store's design, how do I go back?", ar: "أفسدت شيئًا في تصميم متجري، كيف أرجع؟" },
    answer: {
      en: "In the editor, «Undo» at the top takes back your last changes. If you already published, open the «…» menu, then «Published versions», and return to an earlier one.",
      ar: "في المحرر، زر «تراجع» بالأعلى يلغي آخر تعديلاتك. وإن كنت نشرتها، فافتح قائمة «…» ثم النسخ المنشورة، وارجع إلى نسخة سابقة.",
    },
    to: "/website",
    words: "undo go back restore previous version broke design rollback ارجع التعديل رجع التصميم بوظت التصميم خربت الموقع نسخه قديمه تراجع ارجع زي الاول",
  },
  {
    id: "store-copies",
    topic: "store",
    question: { en: "Can I keep a copy of my store before I change it?", ar: "هل أستطيع حفظ نسخة من متجري قبل تعديله؟" },
    answer: {
      en: "Yes: in the Store editor, press «Save a copy» beside your store. Edit the copy on its own, and press «Publish» when you want it live: the store it replaces is kept there too.",
      ar: "نعم: في محرر المتجر اضغط «حفظ نسخة» بجوار متجرك. عدّل النسخة وحدها، واضغط «نشر» عندما تريدها للعملاء: والمتجر الذي تحل مكانه يُحفظ هناك أيضًا.",
    },
    to: "/website",
    when: STORE_COPIES_ENABLED,
    words: "copy of my store duplicate theme backup keep a copy draft theme season نسخه من المتجر احتفظ بنسخه نسخ احتياطي اكرر المتجر نسخه من التصميم",
  },
  {
    id: "see-on-phone",
    topic: "store",
    question: { en: "How do I see my store as it looks on a phone?", ar: "كيف أرى متجري كما يظهر على الهاتف؟" },
    answer: {
      en: "In the editor, switch the preview size at the top to the phone. Look at it before you publish: most shoppers come from one.",
      ar: "في المحرر، بدّل حجم المعاينة بالأعلى إلى الهاتف. انظر إليه قبل النشر، فأغلب المشترين يأتون منه.",
    },
    to: "/website",
    words: "mobile phone preview how it looks on phone شكل المتجر علي الموبايل اشوفه من الموبايل معاينه الهاتف الموبايل",
  },
  {
    id: "html-section",
    topic: "store",
    question: { en: "Can I add my own HTML and CSS?", ar: "هل أستطيع إضافة HTML وCSS خاص بي؟" },
    answer: {
      en: "Yes: in the editor add the section «HTML code» and write your HTML and CSS in it. It is shown in a frame of its own, so it can't upset the rest of the page.",
      ar: "نعم: في المحرر أضف قسم «كود HTML» واكتب فيه HTML وCSS. يظهر في إطار مستقل، فلا يؤثر في باقي الصفحة.",
    },
    to: "/website",
    when: HTML_BLOCKS_ENABLED,
    words: "html css custom code embed code كود اتش تي ام ال سي اس اس اضيف كود كود خاص",
  },
  {
    id: "delete-product",
    topic: "products",
    question: { en: "How do I delete a product?", ar: "كيف أحذف منتجًا؟" },
    answer: {
      en: "On «Products», tick it, press «Delete» and choose: archive it (it leaves the store and can come back) or delete it for good. One that has orders can only be archived, so your old orders keep it.",
      ar: "في «المنتجات» حدّد المنتج واضغط «حذف» ثم اختر: أرشفته (يختفي من المتجر ويمكن إرجاعه) أو حذفه نهائيًا. المنتج الذي عليه طلبات يُؤرشف فقط، حتى تبقى طلباتك القديمة كما هي.",
    },
    to: "/catalog",
    words: "delete product remove product archive product احذف منتج امسح منتج اشيل منتج حذف المنتج ارشفه",
  },
  {
    id: "copy-product",
    topic: "products",
    question: { en: "How do I copy a product?", ar: "كيف أنسخ منتجًا؟" },
    answer: {
      en: "On «Products», tick it and press «Duplicate»: you get a copy to change, without writing it all again.",
      ar: "في «المنتجات» حدّد المنتج واضغط «نسخ»: تحصل على نسخة تعدّلها دون كتابة كل شيء من جديد.",
    },
    to: "/catalog",
    words: "duplicate product copy product clone نسخه من منتج انسخ منتج اكرر المنتج تكرار",
  },
  {
    id: "picture-refused",
    topic: "products",
    question: { en: "Why won't my picture upload?", ar: "لماذا لا تُرفع الصورة؟" },
    answer: {
      en: "A picture can be up to 5 MB. If yours is larger, make it smaller or send it to yourself on WhatsApp and use that copy; if it is smaller and still refused, tell support which picture it is.",
      ar: "الحد الأقصى للصورة 5 ميجابايت. إن كانت أكبر فصغّرها، أو أرسلها إلى نفسك على واتساب واستخدم تلك النسخة. وإن كانت أصغر وما زالت تُرفض فأخبر الدعم بها.",
    },
    to: "/media",
    words: "picture upload failed image too large can't upload photo الصور مش بترفع الصوره مش بتترفع مش عارف ارفع صوره حجم الصوره كبير رفع الصور",
  },
  {
    id: "code-not-working",
    topic: "offers",
    question: { en: "Why isn't my discount code working?", ar: "لماذا كود الخصم لا يعمل؟" },
    answer: {
      en: "Open it in «Discount codes» and check: is it active, have its dates started and not ended, is there a minimum order the cart doesn't reach, and has it reached its number of uses?",
      ar: "افتحه في صفحة أكواد الخصم وراجع: هل هو مفعّل؟ وهل بدأ تاريخه ولم ينته؟ وهل له حد أدنى للطلب لا تصل إليه السلة؟ وهل بلغ عدد مرات استخدامه؟",
    },
    to: "/discounts",
    words: "coupon not working discount code invalid code rejected كود الخصم مش شغال الكوبون مش شغال الكود مش راضي يشتغل الكود مش بيخصم",
  },
  {
    id: "pixel-not-working",
    topic: "marketing",
    question: { en: "Why isn't my pixel recording?", ar: "لماذا البيكسل لا يسجّل؟" },
    answer: {
      en: "Check in «Marketing» that its number is the same as in your ads account and that it is on. Then open your store yourself, without an ad blocker, and look at the ad platform's own events page: they can take some minutes to show.",
      ar: "راجع في «التسويق» أن رقمه مطابق لرقمه في حساب الإعلانات وأنه مفعّل. ثم افتح متجرك بنفسك من متصفح بلا مانع إعلانات، وانظر صفحة الأحداث في منصة الإعلانات: قد تتأخر بضع دقائق.",
    },
    to: "/marketing",
    words: "pixel not working pixel not firing events not showing البيكسل مش شغال البيكسل مش بيسجل البيكسل مش بيقرا الاحداث مش بتظهر",
  },
  {
    id: "stock-drops",
    topic: "products",
    question: { en: "Why does my stock go down by itself?", ar: "لماذا ينقص المخزون وحده؟" },
    answer: {
      en: "Orders take their pieces out of it, and a cancelled one puts them back. Compare the difference with the product's orders first, then with what your team changed in «Activity log».",
      ar: "الطلبات تخصم قطعها منه، والطلب الملغي يعيدها. قارن الفرق بطلبات المنتج أولًا، ثم بما غيّره فريقك في «سجل النشاط».",
    },
    to: "/activity",
    when: !STOCK_HISTORY_ENABLED,
    words: "stock goes down by itself stock wrong inventory decreasing المخزون بيقل لوحده المخزون بينقص المخزون غلط الكميه بتقل",
  },
  {
    id: "plan-price",
    topic: "settings",
    question: { en: "How much is the subscription?", ar: "بكم الاشتراك؟" },
    answer: {
      en: "Open «My Plan», then «Plans»: it shows the one you are on, what each of the others costs, and what each one opens.",
      ar: "افتح «خطتي» ثم «الخطط»: تظهر خطتك الحالية، وسعر كل خطة أخرى، وما تتيحه كل واحدة.",
    },
    to: "/subscription?tab=plans",
    words: "subscription price plan cost how much is zimos بكام الاشتراك الاشتراك بكام سعر الاشتراك الخطه بكام زيموس بكام",
  },
  {
    id: "cancel-plan",
    topic: "settings",
    question: { en: "How do I cancel my plan or close my store?", ar: "كيف ألغي اشتراكي أو أغلق متجري؟" },
    answer: {
      en: "There is no button for it here: write to support and the team does it with you. Before that, download your orders and customers. If the price is the reason, look at the other plans first.",
      ar: "لا يوجد زر لذلك هنا: راسل الدعم وسينفذه الفريق معك. وقبلها نزّل طلباتك وعملاءك. وإن كان السعر هو السبب فانظر إلى الخطط الأخرى أولًا.",
    },
    to: "/support",
    words: "cancel subscription delete store close store delete account الغي الاشتراك الغي اشتراكي الغاء الاشتراك امسح المتجر احذف المتجر اقفل المتجر امسح الحساب احذف حسابي",
  },
  {
    id: "change-currency",
    topic: "settings",
    question: { en: "How do I change my store's currency?", ar: "كيف أغيّر عملة متجري؟" },
    answer: {
      en: "I know no button for it in the dashboard: ask support. Changing it touches every price and every order you already have, so it is worth doing with someone.",
      ar: "لا أعرف زرًا لذلك في لوحة التحكم: اسأل الدعم. تغييرها يمس كل أسعارك وطلباتك السابقة، فالأفضل أن يتم مع أحد من الفريق.",
    },
    to: "/support",
    words: "change currency sell in dollars usd sar store currency اغير العمله عمله المتجر ابيع بالدولار ريال دولار",
  },
  {
    id: "own-domain",
    topic: "store",
    question: { en: "How do I connect my own domain?", ar: "كيف أربط الدومين الخاص بي؟" },
    answer: {
      en: "Connecting your own domain isn't open in this dashboard yet. Write to support with the name you own, and the team will tell you what can be done.",
      ar: "ربط دومين خاص غير متاح في لوحة التحكم هذه بعد. راسل الدعم باسم الدومين الذي تملكه، وسيخبرك الفريق بما يمكن.",
    },
    to: "/support",
    when: !CUSTOM_DOMAINS_ENABLED,
    words: "domain connect domain custom domain own domain dns دومين الدومين اربط دومين نطاق النطاق دومين خاص",
  },
  {
    id: "forgot-password",
    topic: "account",
    question: { en: "I forgot my password", ar: "نسيت كلمة المرور" },
    answer: {
      en: "On the sign-in page press «Forgot password?» and write your email: a link to choose a new one comes to you. If you are signed in, change it from «Profile and security» in Settings.",
      ar: "في صفحة الدخول اضغط «نسيت كلمة المرور؟» واكتب بريدك: يصلك رابط لاختيار كلمة جديدة. وإن كنت داخلًا الآن فغيّرها من «الحساب والأمان» في الإعدادات.",
    },
    to: "/settings?tab=security",
    words: "forgot password reset password lost password نسيت الباسورد الباسورد ضاع نسيت كلمه السر",
  },
  {
    id: "change-password",
    topic: "account",
    question: { en: "How do I change my password?", ar: "كيف أغيّر كلمة المرور؟" },
    answer: {
      en: "In Settings open «Profile and security» and press «Change your password»: a link to set a new one comes to your email.",
      ar: "في الإعدادات افتح «الحساب والأمان» واضغط «تغيير كلمة المرور»: يصلك على بريدك رابط لتعيين كلمة جديدة.",
    },
    to: "/settings?tab=security",
    words: "change password new password اغير الباسورد تغيير الباسورد اغير كلمه السر باسورد",
  },
  {
    id: "account-stolen",
    topic: "account",
    question: { en: "I think someone got into my account", ar: "أظن أن أحدًا دخل حسابي" },
    answer: {
      en: "Do this now:\n1. Change your password from «Profile and security» in Settings\n2. Sign out of all devices from the same page\n3. Look in «Activity log» at what was changed\nThen tell support, whatever you find.",
      ar: "افعل هذا الآن:\n1. غيّر كلمة المرور من «الحساب والأمان» في الإعدادات\n2. سجّل الخروج من كل الأجهزة من الصفحة نفسها\n3. انظر في «سجل النشاط» ماذا تغيّر\nثم أخبر الدعم مهما وجدت.",
    },
    to: "/settings?tab=security",
    words: "hacked stolen account someone logged in حسابي اتسرق اتهكر حسابي اتهكرت حد دخل حسابي سرقه الحساب هاك",
  },
  {
    id: "something-broken",
    topic: "account",
    question: { en: "Something isn't working", ar: "شيء لا يعمل" },
    answer: {
      en: "Tell me which page and what you see, and I'll look for it: the product, the store, the pixel, a code? Meanwhile, reload the page: it fixes a lot. If it stays, support will want a picture of it.",
      ar: "أخبرني بالصفحة وبما يظهر لك وسأبحث معك: المنتج، أم المتجر، أم البيكسل، أم كود؟ وفي هذه الأثناء أعد تحميل الصفحة فهذا يحل الكثير. وإن بقيت المشكلة فسيحتاج الدعم صورة منها.",
    },
    to: "/support",
    words: "problem error not working broken bug issue مشكله عندي مشكله مش شغال ايرور في ايرور خطا بايظ عطلان مش راضي يفتح",
  },
  {
    id: "slow-store",
    topic: "store",
    question: { en: "My store is slow", ar: "متجري بطيء" },
    answer: {
      en: "Pictures are the usual reason: use fewer and lighter ones at the top of the page, and one video at most. Try it from another phone and another network too. If it stays slow, send support its link and the time.",
      ar: "الصور هي السبب المعتاد: استخدم صورًا أقل وأخف أعلى الصفحة، وفيديو واحدًا على الأكثر. وجرّبه من هاتف آخر وشبكة أخرى. وإن بقي بطيئًا فأرسل للدعم الرابط والوقت.",
    },
    to: "/website",
    words: "slow store slow website loading speed الموقع بطيء المتجر بطيء الموقع تقيل بيحمل ببطء سرعه الموقع",
  },
  {
    id: "what-is-zimos",
    topic: "account",
    question: { en: "What is Zimos?", ar: "ما زيموس؟" },
    answer: {
      en: "Zimos is where you build your store and run it: the store and funnels, products and stock, orders and their calls, shipping, customers, marketing and the numbers, all in one place 💚",
      ar: "زيموس مكان واحد تبني فيه متجرك وتديره: المتجر ومسارات البيع، والمنتجات والمخزون، والطلبات ومكالماتها، والشحن، والعملاء، والتسويق، والأرقام 💚",
    },
    to: "/",
    words: "what is zimos about zimos زيموس ايه يعني ايه زيموس زيموس بيعمل ايه عن زيموس",
  },
  {
    id: "pos-off",
    topic: "orders",
    question: { en: "Is there a cashier for my shop?", ar: "هل يوجد كاشير لمحلي؟" },
    answer: {
      en: "The cashier isn't open in this dashboard yet. Until then «Create order» writes down a sale made by hand. Tell the team you want it from «Suggest a feature»: it helps them choose what opens next.",
      ar: "شاشة الكاشير غير متاحة في لوحة التحكم هذه بعد. وحتى ذلك الوقت يسجّل «إنشاء طلب» البيع الذي تم يدويًا. أخبر الفريق أنك تريدها من «اقترح ميزة»، فهذا يساعدهم في اختيار ما يُفتح تاليًا.",
    },
    when: !POS_ENABLED,
    words: "pos cashier point of sale shop till كاشير نقطه بيع محل فرع",
  },
  {
    id: "loyalty-off",
    topic: "offers",
    question: { en: "Can customers collect points?", ar: "هل يجمع العملاء نقاط ولاء؟" },
    answer: {
      en: "Loyalty points aren't open in this dashboard yet. A discount code sent to those who bought before does a good part of it. Tell the team you want it from «Suggest a feature»: it helps them choose what opens next.",
      ar: "نقاط الولاء غير متاحة في لوحة التحكم هذه بعد. وكود خصم ترسله إلى من اشترى من قبل يؤدي جزءًا كبيرًا منها. أخبر الفريق أنك تريدها من «اقترح ميزة»، فهذا يساعدهم في اختيار ما يُفتح تاليًا.",
    },
    when: !LOYALTY_ENABLED,
    words: "loyalty points rewards program نقاط الولاء نقط مكافات",
  },
  {
    id: "gift-cards-off",
    topic: "offers",
    question: { en: "Can I sell gift cards?", ar: "هل أبيع بطاقات هدايا؟" },
    answer: {
      en: "Gift cards aren't open in this dashboard yet. Tell the team you want it from «Suggest a feature»: it helps them choose what opens next.",
      ar: "بطاقات الهدايا غير متاحة في لوحة التحكم هذه بعد. أخبر الفريق أنك تريدها من «اقترح ميزة»، فهذا يساعدهم في اختيار ما يُفتح تاليًا.",
    },
    when: !GIFT_CARDS_ENABLED,
    words: "gift card gift cards voucher كارت هديه كروت هدايا بطاقه هديه",
  },
  {
    id: "blog-off",
    topic: "store",
    question: { en: "Can I write a blog?", ar: "هل أكتب مدونة؟" },
    answer: {
      en: "The blog isn't open in this dashboard yet. A page of your own can hold an article meanwhile. Tell the team you want it from «Suggest a feature»: it helps them choose what opens next.",
      ar: "المدونة غير متاحة في لوحة التحكم هذه بعد. ويمكن لصفحة تنشئها أن تحمل مقالك حتى ذلك الوقت. أخبر الفريق أنك تريدها من «اقترح ميزة»، فهذا يساعدهم في اختيار ما يُفتح تاليًا.",
    },
    when: !BLOG_ENABLED,
    words: "blog article articles post مدونه المدونه مقال مقالات",
  },

  // ── Selling more: advice, true on any store ─────────────────────────────
  {
    id: "sell-first",
    topic: "selling",
    question: { en: "How do I get my first order?", ar: "كيف أحصل على أول طلب؟" },
    answer: {
      en: "Start close:\n- Send your link to friends and past customers and ask for their honest opinion\n- Put it in your Facebook, Instagram and WhatsApp bio\n- Then a small ad on one product, not on the whole store\nThe first ten orders teach you more than any course.",
      ar: "ابدأ بالأقرب:\n- أرسل رابط متجرك إلى معارفك وعملائك السابقين واطلب رأيهم بصراحة\n- ضعه في صفحتك على فيسبوك وإنستجرام وواتساب\n- ثم إعلان صغير على منتج واحد، لا على المتجر كله\nأول عشرة طلبات تعلّمك أكثر من أي كورس.",
    },
    words: "first order first sale how to start selling get customers اول اوردر اول طلب اول بيعه اكسب اكسب ازاي اجيب عملاء ازاي ابيع اجيب زباين",
  },
  {
    id: "sell-more",
    topic: "selling",
    question: { en: "How do I sell more?", ar: "كيف أزيد مبيعاتي؟" },
    answer: {
      en: "Three doors, in this order:\n- **More of your visitors buy:** clearer photos, a price that stands out, reviews\n- **Each order is bigger:** a bundle, or free shipping above an amount\n- **More visitors:** raise the ads only after the first two\nWhich one shall we start with?",
      ar: "ثلاثة أبواب بهذا الترتيب:\n- **أن يشتري عدد أكبر من زوارك:** صور أوضح، وسعر ظاهر، وتقييمات\n- **أن يكبر كل طلب:** باقة، أو شحن مجاني فوق مبلغ\n- **زوار أكثر:** زد الإعلانات بعد الأول والثاني فقط\nبأيها نبدأ؟",
    },
    words: "sell more increase sales grow boost sales ازود المبيعات ازود البيع اكبر المتجر ابيع اكتر ازاي ازود مبيعاتي نصيحه نصايح للبيع",
  },
  {
    id: "price-it",
    topic: "selling",
    question: { en: "How do I price a product?", ar: "كيف أسعّر منتجًا؟" },
    answer: {
      en: "Add up what one delivered order costs you: the product, the packaging, the ad that brought it, and its share of the parcels that come back. Your price has to cover that and leave your profit. Then look at two or three competitors: if you are dearer, say why on the page.",
      ar: "اجمع تكلفة الطلب الواحد المُسلَّم: المنتج، والتغليف، والإعلان الذي جلبه، ونصيبه من الشحنات المرتجعة. يجب أن يغطي سعرك ذلك ويترك ربحك. ثم انظر إلى منافسَين أو ثلاثة: إن كنت أغلى فقل السبب في الصفحة.",
    },
    words: "price pricing how much should i charge margin profit اسعر المنتج تسعير احط سعر كام السعر المناسب هامش الربح",
  },
  {
    id: "describe-it",
    topic: "selling",
    question: { en: "How do I write a good product description?", ar: "كيف أكتب وصفًا جيدًا للمنتج؟" },
    answer: {
      en: "Open with what it does for the buyer, not with its name. Then:\n- 3 or 4 short points: material, size, what is in the box\n- One line that answers the biggest worry\n- When it arrives and how to exchange it\nRead it aloud: if you would not say it to a customer, rewrite it.",
      ar: "ابدأ بما يفعله المنتج للمشتري، لا باسمه. ثم:\n- 3 أو 4 نقاط قصيرة: الخامة، والمقاس، وما في العلبة\n- سطر يرد على أكبر قلق عنده\n- متى يصل وكيف يستبدله\nاقرأه بصوت عالٍ: إن كنت لا تقوله لعميل فأعد كتابته.",
    },
    words: "product description write description copywriting وصف المنتج اكتب وصف كتابه الوصف وصف حلو",
  },
  {
    id: "photos",
    topic: "selling",
    question: { en: "How do I take good product photos?", ar: "كيف أصوّر منتجاتي جيدًا؟" },
    answer: {
      en: "Daylight beside a window, a plain background and a clean lens beat an expensive camera 📸 Take one whole shot, one close to the material, one in someone's hands to show the size, and a short video of it in use.",
      ar: "ضوء النهار بجانب نافذة، وخلفية سادة، وعدسة نظيفة أفضل من كاميرا غالية 📸 خذ صورة كاملة، وأخرى قريبة من الخامة، وثالثة في يد شخص لتوضح الحجم، وفيديو قصير أثناء الاستخدام.",
    },
    words: "photos photography pictures take pictures shoot product تصوير اصور المنتج صور حلوه تصوير المنتجات كاميرا",
  },
  {
    id: "ads-start",
    topic: "selling",
    question: { en: "How do I start with ads?", ar: "كيف أبدأ بالإعلانات؟" },
    answer: {
      en: "One product, one clear offer, two or three different videos, and a daily amount you can afford to lose while you learn. Connect your pixel first. Leave it a few days before you judge, and judge by the cost of a **delivered** order, not by likes.",
      ar: "منتج واحد، وعرض واضح، وفيديوهان أو ثلاثة مختلفة، ومبلغ يومي تتحمل خسارته وأنت تتعلم. اربط البيكسل أولًا. اتركه بضعة أيام قبل أن تحكم، واحكم بتكلفة الطلب **المُسلَّم** لا بالإعجابات.",
    },
    words: "start ads advertising facebook ads campaign budget اعمل اعلان ابدا اعلانات اعلانات فيسبوك ميزانيه الاعلان ممول حمله اعلانيه",
  },
  {
    id: "confirm-call",
    topic: "selling",
    question: { en: "What do I say on the confirmation call?", ar: "ماذا أقول في مكالمة التأكيد؟" },
    answer: {
      en: "Short and warm 📞\n1. Your name and the store's name\n2. What they ordered and the full amount with shipping\n3. The address, with a landmark\n4. The day it arrives, and ask them to have the amount ready\nEnd with: «Is there anything you would like to ask before I send it?»",
      ar: "قصيرة وودودة 📞\n1. اسمك واسم المتجر\n2. ما طلبه والمبلغ كاملًا مع الشحن\n3. العنوان مع علامة مميزة\n4. يوم الوصول، واطلب تجهيز المبلغ\nواختمها بـ: «هل تحب أن تسأل عن شيء قبل الإرسال؟»",
    },
    words: "confirmation call script what to say on the phone سكريبت التاكيد اقول ايه في المكالمه اكلم العميل ازاي مكالمه التاكيد",
  },
  {
    id: "too-expensive",
    topic: "selling",
    question: { en: "A customer says it's too expensive", ar: "العميل يقول إن السعر غالٍ" },
    answer: {
      en: "Don't lower it at once. Agree that the price matters, then say what it includes: the material, the exchange, how long it lasts. If they still hesitate, offer something instead of a discount: two pieces at a better price, or free shipping.",
      ar: "لا تخفّض السعر فورًا. وافقه على أن السعر مهم، ثم اذكر ما يشمله: الخامة، والاستبدال، وكم يدوم. وإن ظل مترددًا فاعرض شيئًا بدل الخصم: قطعتين بسعر أفضل، أو شحنًا مجانيًا.",
    },
    words: "too expensive price is high customer wants discount bargain غالي العميل بيقول غالي السعر عالي بيفاصل عايز خصم فصال",
  },
  {
    id: "angry-customer",
    topic: "selling",
    question: { en: "How do I answer an angry customer?", ar: "كيف أرد على عميل غاضب؟" },
    answer: {
      en: "Fast, and calmly 🤍 Thank them for telling you, repeat the problem in your own words so they feel heard, then give one clear solution with a day for it. Never argue in public comments: answer once kindly, and finish in a message.",
      ar: "بسرعة وهدوء 🤍 اشكره لأنه أخبرك، وأعد المشكلة بكلماتك ليشعر أنك سمعته، ثم قدّم حلًا واحدًا واضحًا بموعد. لا تجادل في التعليقات العامة: رد مرة بلطف، وأكمل في رسالة خاصة.",
    },
    words: "angry customer complaint upset bad review عميل زعلان عميل متضايق شكوي بيشتكي تقييم وحش عميل عصبي",
  },
  {
    id: "season",
    topic: "selling",
    question: { en: "How do I prepare for a season or an offer?", ar: "كيف أستعد لموسم أو عرض؟" },
    answer: {
      en: "Two weeks before: check the stock of your best sellers, agree with the courier, and prepare the photos. During it: one simple offer with a real end date. After it: write to those who bought. Never invent a discount on a raised price: customers remember.",
      ar: "قبلها بأسبوعين: راجع مخزون الأكثر مبيعًا، واتفق مع شركة الشحن، وجهّز الصور. أثناءها: عرض واحد بسيط بموعد انتهاء حقيقي. بعدها: راسل من اشترى. ولا تصنع خصمًا على سعر مرفوع، فالعملاء يتذكرون.",
    },
    words: "season black friday ramadan eid offer prepare campaign موسم رمضان العيد الجمعه البيضاء بلاك فرايداي عروض الموسم اجهز للموسم",
  },
  {
    id: "what-to-sell",
    topic: "selling",
    question: { en: "What should I sell?", ar: "ماذا أبيع؟" },
    answer: {
      en: "Something you can explain well, that is light to ship, that leaves you a real profit after the ad and the returns, and that people already look for. Test it with a few pieces before you buy a lot of it.",
      ar: "شيئًا تجيد شرحه، وخفيفًا في الشحن، ويترك ربحًا حقيقيًا بعد الإعلان والمرتجعات، ويبحث عنه الناس بالفعل. جرّبه بقطع قليلة قبل أن تشتري كمية.",
    },
    words: "what to sell winning product product idea niche ابيع ايه منتج كسبان فكره منتج اختار منتج مشروع",
  },
  {
    id: "repeat",
    topic: "selling",
    question: { en: "How do I get customers to come back?", ar: "كيف أجعل العملاء يعودون؟" },
    answer: {
      en: "A note of thanks in the parcel, a message a few days after it arrives to ask if they liked it, and a code for the next order. Someone who bought and was happy costs far less than someone new 💚",
      ar: "كلمة شكر داخل الشحنة، ورسالة بعد أيام من وصولها تسأل إن أعجبته، وكود للطلب القادم. من اشترى وكان سعيدًا يكلفك أقل بكثير من عميل جديد 💚",
    },
    words: "repeat customers come back loyalty retention العميل يرجع تاني يشتري تاني ارجع العملاء عملاء دايمين ولاء",
  },
  {
    id: "best-time",
    topic: "selling",
    question: { en: "When is the best time to sell?", ar: "ما أفضل وقت للبيع؟" },
    answer: {
      en: "Your own numbers know best: look at the days and hours your orders came in, and put your ads and messages just before them. Evenings and the days salaries arrive are a good place to start testing ⏰",
      ar: "أرقامك تعرف أكثر: انظر إلى الأيام والساعات التي جاءت فيها طلباتك، وضع إعلاناتك ورسائلك قبلها مباشرة. المساء وأيام نزول المرتبات بداية جيدة للتجربة ⏰",
    },
    words: "best time to sell when to post when to advertise احسن وقت للبيع امتي انشر وقت الاعلان انسب وقت",
  },
];

export const HELP_REPLIES: readonly HelpReply[] = ALL_HELP_REPLIES.filter((r) => r.when !== false).map(replyInApps);

/** The answer whose own question this is, word for word, in either language. */
export function replyAsked(typed: string): HelpReply | undefined {
  const asked = foldText(typed);
  return HELP_REPLIES.find((reply) => foldText(reply.question.ar) === asked || foldText(reply.question.en) === asked);
}

/** The face each subject's answers open with. */
const FACE: Record<HelpReply["topic"], string> = {
  chat: "🙂",
  selling: "💡",
  products: "🛍️",
  orders: "📦",
  store: "🎨",
  funnels: "🎯",
  offers: "🎁",
  shipping: "🚚",
  customers: "👥",
  marketing: "📣",
  analytics: "📊",
  settings: "⚙️",
  account: "🧭",
};

/** How close two answers of a subject stand in the list above: the neighbours are the ones asked together. */
const near = (from: HelpReply, other: HelpReply) => -Math.abs(HELP_REPLIES.indexOf(from) - HELP_REPLIES.indexOf(other));

/** An answer as the conversation shows the API's: its words, its guide's steps, and its page to open. */
export function replyAnswer(reply: HelpReply, locale: Locale, openPage: string): AssistantAnswer {
  return {
    text: `${FACE[reply.topic]} ${textIn(reply.answer, locale)}`,
    guide: reply.guide ?? null,
    links: reply.to && !reply.guide ? [{ label: openPage, to: reply.to }] : [],
    // Another two about the same subject, so the talk has somewhere to go.
    next: HELP_REPLIES.filter((other) => other.topic === reply.topic && other.id !== reply.id && reply.topic !== "chat")
      .sort((a, b) => near(reply, b) - near(reply, a))
      .slice(0, 2)
      .map((other) => textIn(other.question, locale)),
    support: reply.id === "human" || reply.id === "not-understood",
  };
}
