import { inLanguage } from "@/i18n/LocaleContext";
import { EXTRA_AR } from "./builderExtraBlocks";
import type { PageElementType } from "@store-builder/api-client";
import type { EditorLocale } from "./editorUi";
import { SHOWCASE_LABEL_AR } from "./showcaseBlocks";
import { XS_CONTENT_AR, XS_FIELD_AR, XS_HINT_AR, XS_LABEL_AR, XS_OPTION_AR, XS_PRESET_AR, XS_TYPES } from "./xsBlocks";

/**
 * The Arabic of the page editor's blocks: their names, fields, hints, options
 * and ready content.
 *
 * English strings stay where they are (ELEMENT_SPECS, BLOCK_PRESETS, the
 * components); this module only holds the Arabic side and falls back to the
 * English value for anything it doesn't know. That English goes through the
 * dictionary of the language the dashboard is read in (LocaleContext).
 */

export { EditorLocaleContext, editorUi, useEditorLocale, type EditorLocale, type EditorUi } from "./editorUi";

const ELEMENT_LABEL_AR: Record<PageElementType, string> = {
  heading: "عنوان",
  text: "نص",
  rich_text: "نص طويل",
  image: "صورة",
  gallery: "معرض صور",
  button: "زر",
  video: "فيديو",
  embed: "تضمين",
  spacer: "مسافة",
  divider: "فاصل",
  icon: "أيقونة",
  list: "قائمة",
  accordion: "أكورديون",
  faq: "أسئلة شائعة",
  testimonial: "رأي عميل",
  countdown: "عداد تنازلي",
  form: "نموذج",
  map: "خريطة",
  social_icons: "روابط التواصل",
  product_card: "منتج واحد",
  shoppable_image: "صورة تفاعلية",
  product_list: "شبكة منتجات",
  collection_list: "المجموعات",
  cart: "السلة",
  shader_hero: "واجهة متحركة",
  product_3d: "منتج مجسم",
  orbit_gallery: "عرض دوار",
  scroll_story: "قصة مع التمرير",
  marquee: "شريط عبارات متحرك",
  comparison: "جدول مقارنة",
  text_link: "رابط نصي",
  tabs: "تبويبات",
  toggle: "عنصر قابل للفتح",
  carousel: "صور متحركة",
  stars_display: "تقييم بالنجوم",
  price: "سعر المنتج",
  reviews_list: "تقييمات العملاء",
  cod_form: "نموذج الطلب (الدفع عند الاستلام)",
  checkout_summary: "ملخص السلة",
  order_summary: "ملخص الطلب",
  upsell_accept_button: "زر قبول العرض",
  upsell_decline_link: "رابط رفض العرض",
  repeater: "مكرر",
  html_block: "كود HTML",
  ...SHOWCASE_LABEL_AR,
  ...XS_LABEL_AR,
};

/** Keyed "<elementType>.<propKey>" first, then by the bare prop key. */
const FIELD_LABEL_AR: Record<string, string> = {
  "repeater.source": "كرر لكل",
  "repeater.layout": "التخطيط",
  "repeater.limit": "الحد الأقصى",
  "text_link.href": "الرابط",
  "text_link.newTab": "يفتح في تبويب جديد",
  "tabs.items": "التبويبات",
  "toggle.body": "النص",
  "toggle.open": "يبدأ مفتوحا",
  "stars_display.rating": "عدد النجوم",
  "stars_display.label": "النص بجانب النجوم",
  "price.showCompareAt": "إظهار السعر قبل الخصم",
  "price.size": "الحجم",
  "reviews_list.limit": "عدد التقييمات",
  "checkout_summary.buttonLabel": "نص الزر",
  "upsell_accept_button.label": "نص الزر",
  "upsell_decline_link.label": "نص الرابط",
  "form.extraFields": "حقول نصية إضافية",
  "form.choiceLabel": "قائمة اختيار — عنوانها",
  "form.choices": "قائمة اختيار — الاختيارات",
  "form.checkboxLabel": "مربع اختيار — عنوانه",
  "xs_rail.eyebrow": "سطر صغير فوق العنوان",
  "xs_rail.heading": "العنوان",
  "xs_rail.caption": "السطر تحت الشماعة",
  "xs_rail.hanger": "الشماعة",
  "xs_rail.sidePhotos": "الصورة الثالثة من الجنب",
  "xs_rail.autoplay": "تقليب القطع واحدة تلو الأخرى",
  "video.url": "رابط الفيديو أو كود التضمين",
  "video.title": "العنوان (اختياري)",
  "video.caption": "وصف تحت الفيديو (اختياري)",
  "video.aspect": "شكل الفيديو",
  "video.maxWidth": "عرض الفيديو",
  "video.rounded": "حواف مستديرة",
  "image.size": "حجم الصورة",
  "image.width": "العرض (%)",
  "image.ratio": "شكل الصورة",
  "product_cards.tabs": "التبويبات",
  focusY: "الجزء الظاهر من الصورة (رأسيا)",
  focusX: "الجزء الظاهر من الصورة (أفقيا)",
  "gallery.fit": "شكل الصور",
  text: "النص",
  level: "المستوى",
  src: "الصورة",
  alt: "النص البديل",
  href: "الرابط",
  title: "العنوان",
  images: "الصور",
  columns: "عدد الأعمدة",
  "button.label": "نص الزر",
  buttonSize: "الحجم",
  "countdown.label": "النص",
  variant: "المظهر",
  "embed.url": "رابط التضمين",
  height: "الارتفاع (px)",
  style: "النمط",
  name: "اسم الأيقونة",
  size: "الحجم (px)",
  "list.items": "العناصر",
  "accordion.items": "الصفوف",
  "faq.items": "الأسئلة",
  quote: "كلام العميل",
  author: "الاسم",
  rating: "التقييم",
  endsInHours: "أو: ينتهي بعد هذا العدد من الساعات من النشر",
  endsAt: "ينتهي في",
  submitLabel: "نص زر الإرسال",
  successMessage: "الرسالة بعد الإرسال",
  tags: "وسوم تضاف لجهة الاتصال (افصل بفاصلة)",
  contactTags: "وسوم تضاف للعميل (افصل بفاصلة)",
  "map.address": "العنوان على الخريطة",
  zoom: "درجة التكبير",
  links: "الروابط",
  productId: "المنتج",
  showPrice: "إظهار السعر",
  showBuyButton: "إظهار زر الشراء",
  source: "المعروض",
  limit: "العدد",
  subtitle: "السطر الفرعي",
  ctaLabel: "نص الزر",
  ctaHref: "رابط الزر",
  modelUrl: "ملف 3D (.glb)",
  collectionId: "المجموعة",
  steps: "الخطوات",
  "marquee.items": "العبارات",
  speed: "السرعة",
  tone: "المظهر",
  usLabel: "اسم عمودك",
  themLabel: "اسم العمود الثاني",
  "comparison.rows": "الصفوف",
  "gallery.layout": "شكل العرض",
  "hero_slider.height": "الارتفاع على الكمبيوتر (بكسل)",
  "hero_slider.heightTablet": "الارتفاع على التابلت (بكسل)",
  "hero_slider.heightMobile": "الارتفاع على الهاتف (بكسل)",
  "image_banner.phoneText": "مكان الكلام على الهاتف",
};

const FIELD_HINT_AR: Record<string, string> = {
  "countdown.endsAt": "تاريخ ووقت ثابتان، والموعد نفسه لكل زائر.",
  "countdown.endsInHours": "إذا لم تحدد تاريخا: يحوله النشر إلى تاريخ ثابت.",
  "button.contactTags": "في مسار البيع: تضاف إلى العميل الذي يضغطه بعد أن يطلب.",
  "upsell_accept_button.contactTags": "في مسار البيع: تضاف إلى العميل الذي يضغطه بعد أن يطلب.",
  "upsell_decline_link.contactTags": "في مسار البيع: تضاف إلى العميل الذي يضغطه بعد أن يطلب.",
  "cod_form.contactTags": "في مسار البيع: تُضاف إلى العميل عندما يطلب.",
  "rich_text.text": "نص عادي فقط في هذا المحرر. أدوات التنسيق قادمة لاحقًا.",
  "video.aspect": "اتركه فارغًا لاستخدام شكل الفيديو الأصلي.",
  "image.alt": "يصف الصورة لقارئات الشاشة.",
  "image.width": "نسبة من عرض العمود، أو اسحب ركن الصورة في المعاينة. يحل محل الحجم؛ اتركه فارغًا لاستخدام الحجم.",
  "image.ratio": "إطار ثابت للصورة: أي صورة ترفعها تملؤه وتقص على مقاسه. اتركه فارغًا لتحتفظ الصورة بشكلها الأصلي.",
  "image.focusY": "يستخدم مع شكل الصورة: الجزء الذي يبقى ظاهرًا عند قص الصورة. اتركه فارغًا للوسط.",
  "image.focusX": "البداية هي الجهة اليمنى في الصفحة العربية واليسرى في الصفحة الإنجليزية.",
  "image_banner.focusY": "مساحة البانر لا تطابق شكل الصورة غالبًا، فيقتطع جزء من الصورة. اختر الجزء الذي يجب أن يبقى ظاهرًا، أو اتركه فارغًا للوسط.",
  "image_banner.focusX": "البداية هي الجهة اليمنى في الصفحة العربية واليسرى في الصفحة الإنجليزية.",
  "product_cards.tabs": "تبويب لكل مجموعة: اكتب اسم المجموعة كما يظهر في رابطها، أو اتركه فارغًا لتبويب يعرض أحدث المنتجات. مع وجود تبويبات لا يستخدم حقل «المجموعة» أعلاه. التبويب الذي لا يحتوي على منتجات لا يظهر للعملاء.",
  "embed.url": "رابط للتضمين. يرفض الخادم كود HTML الخام.",
  "product_card.productId": "اتركه فارغًا ليعرض منتج الصفحة، أو أحدث منتج إن لم يكن للصفحة منتج.",
  "shoppable_image.imageId": "انسخه من الكتالوج ← الصور التفاعلية.",
  "shader_hero.height": "تتحرك الخلفية بألوان متجرك نفسه.",
  "hero_slider.heightMobile": "اتركه فارغًا ليأخذ السلايدر شكله المعتاد على الهاتف: 4 عرضًا إلى 5 ارتفاعًا، وبحد أقصى 560 بكسل.",
  "product_3d.productId": "اتركه فارغًا ليعرض أحدث منتج.",
  "product_3d.modelUrl":
    "اتركه فارغًا لاستخدام ملف GLB المرفوع مع صور المنتج. بدون ملف يخفى هذا القسم.",
  "orbit_gallery.collectionId": "اتركه فارغًا ليعمل على الكتالوج كله.",
  "xs_rail.collectionId": "اتركه فارغًا ليعمل على الكتالوج كله.",
  "xs_rail.caption": "يظهر حتى يدير العميل قطعة إلى الأمام، فيظهر اسمها مكانه.",
  "xs_rail.hanger":
    "يعلق كل منتج بصورته الأولى، وصورته الثانية هي ظهره. أجمل ما يكون بصور بخلفية شفافة، والمنتج الذي بلا صورة يرسم بلونه.",
  "xs_rail.autoplay": "حتى يلمس العميل الشماعة.",
  "xs_rail.sidePhotos": "فعله إذا كانت الصورة الثالثة لكل منتج مصورة من الجنب: تظهر بها القطع وهي معلقة.",
  "scroll_story.steps": "لكل خطوة صورتها، وتظهر مع تمرير العميل.",
  "marquee.items":
    "كل عبارة بضع كلمات فقط. يتوقف الشريط عندما يمرر العميل المؤشر فوقه أو يصل إليه بلوحة المفاتيح، ويبقى ثابتا لمن يطلب حركة أقل.",
  "comparison.rows": "كلام قصير في كل خانة، أو اكتب yes أو no لتظهر علامة صح أو خطأ.",
  "gallery.layout": "يتجاهل العرض التلقائي عدد الأعمدة، ويعرض الصور بعرض الصفحة واحدة تلو الأخرى.",
};

/** Keyed "<propKey>.<optionValue>". */
const OPTION_LABEL_AR: Record<string, string> = {
  "size.full": "بعرض العمود",
  "size.large": "كبيرة",
  "size.medium": "متوسطة",
  "size.small": "صغيرة",
  "size.icon": "أيقونة",
  "fit.crop": "تملأ الإطار",
  "fit.whole": "الصورة كاملة",
  "ratio.1:1": "مربع (1:1)",
  "ratio.4:3": "أفقي (4:3)",
  "ratio.3:2": "أفقي (3:2)",
  "ratio.16:9": "عريض (16:9)",
  "ratio.21:9": "شريط عريض (21:9)",
  "ratio.3:4": "رأسي (3:4)",
  "ratio.4:5": "رأسي (4:5)",
  "ratio.2:3": "طويل (2:3)",
  "focusY.top": "الأعلى",
  "focusY.center": "الوسط",
  "focusY.bottom": "الأسفل",
  "focusX.start": "البداية",
  "focusX.center": "الوسط",
  "focusX.end": "النهاية",
  "buttonSize.normal": "عادي",
  "buttonSize.large": "كبير",
  "buttonSize.xl": "أكبر",
  "variant.primary": "أساسي",
  "variant.secondary": "ثانوي",
  "variant.outline": "بإطار",
  "style.solid": "متصل",
  "style.dashed": "متقطع",
  "source.newest": "الأحدث",
  "source.featured": "المميزة",
  "source.best_selling": "الأكثر مبيعا",
  "hanger.wood": "خشب",
  "hanger.matte": "مطفأة",
  "hanger.none": "بدون — صوري فيها شماعتها",
  "speed.slow": "بطيئة",
  "speed.normal": "عادية",
  "speed.fast": "سريعة",
  "tone.line": "سطر عادي",
  "tone.primary": "كبسولات بلون العلامة التجارية",
  "layout.grid": "شبكة",
  "layout.slideshow": "عرض تلقائي",
};

/** Keyed by BlockPreset.key. */
const PRESET_AR: Record<string, { label: string; description: string }> = {
  repeater: { label: "مكرر", description: "بطاقة لكل ميزة أو رأي أو سؤال أو تقييم من منتج الصفحة." },
  "cod-form": { label: "نموذج الطلب", description: "اختيارات المنتج ونموذج الشراء. يطلب العميل دون مغادرة الصفحة." },
  "product-price": { label: "سعر المنتج", description: "السعر الحقيقي للمنتج ومعاه السعر قبل الخصم." },
  "reviews-list": { label: "تقييمات العملاء", description: "التقييمات المعتمدة للمنتج بنجومها." },
  "stars-display": { label: "تقييم بالنجوم", description: "صف نجوم وجنبه سطر قصير." },
  "currency-converter": { label: "محول العملة", description: "يعرض الأسعار تقريبيا بعملة أخرى من عملات متجرك (الإعدادات ← العملات)." },
  "cart-summary": { label: "ملخص السلة", description: "محتوى سلة العميل والطريق لإتمام الطلب." },
  "order-summary": { label: "ملخص الطلب", description: "الطلب الذي أتمه العميل للتو، لصفحة الشكر." },
  "upsell-actions": { label: "أزرار العرض", description: "«نعم، أضفه» و«لا شكرًا» لصفحة العرض في مسار البيع." },
  tabs: { label: "تبويبات", description: "أكتر من جزء نص ورا صف عناوين." },
  toggle: { label: "عنصر قابل للفتح", description: "عنوان واحد يتفتح ويظهر نص أكتر." },
  carousel: { label: "صور متحركة", description: "صور تتحرك واحدة بعد الأخرى." },
  "text-link": { label: "رابط نصي", description: "رابط بسيط لصفحة أو لعنوان خارجي." },
  // Ready-made store sections (BLOCK_PRESETS: the "store" group).
  "store-hero-slideshow": { label: "واجهة المتجر مع شرائح", description: "شريط عروض متحرك، وشرائح صور بعرض الشاشة، وأول زر شراء." },
  "store-departments": { label: "تسوق حسب القسم", description: "صف صور للأقسام وتحت كل صورة اسمها. ومن هنا يبدأ التصفح." },
  "store-product-floor": { label: "قسم منتجات", description: "عنوان وسطر وشبكة منتجات من الكتالوج الخاص بك." },
  "store-promo-duo": { label: "لافتتا عروض", description: "لافتتان متجاورتان، لكل منهما عنوانها ورابطها." },
  "store-feature-banner": { label: "صورة كبيرة مع عرض", description: "صورة في جانب، وعنوان وفقرة وزر في الجانب الآخر." },
  "store-brand-strip": { label: "شريط العلامات التجارية", description: "صف لشعارات العلامات التجارية لديك تحت عنوان واحد." },
  "store-journal": { label: "صف المدونة", description: "أربع بطاقات مقالات، في كل بطاقة صورة وعنوان وسطر." },
  "store-service-row": { label: "صف الخدمات", description: "الأمور الأربعة التي يسأل عنها العميل: الشحن، والخدمة، والاسترجاع، والدفع." },
  "store-banner-wide": { label: "لافتة بعرض الصفحة", description: "صورة واحدة بعرض الصفحة كلها، لموسم أو تشكيلة أو تخفيضات." },
  "store-banner-duo": { label: "لافتتان", description: "صورتان متجاورتان، لكل منهما رابطها." },
  "store-banner-trio": { label: "ثلاث لافتات", description: "ثلاث صور متساوية في صف واحد." },
  "store-lookbook-quad": { label: "أربع صور مربعة", description: "عنوان فوق أربع صور، وتحت كل صورة اسمها." },
  "store-mosaic": { label: "فسيفساء صور", description: "صورة طويلة بجانبها صورتان فوق بعضهما، كتالوج إطلالات بلا شرائح." },
  "store-footer": { label: "تذييل المتجر", description: "القسم الأخير: كلمة عن المتجر، وثلاثة أعمدة روابط، وأيقونات الدفع." },
  hero: { label: "واجهة ترحيبية", description: "عنوان كبير وسطر نص وزر يدعو للشراء." },
  heading: { label: "عنوان", description: "عنوان قسم منفرد." },
  text: { label: "نص", description: "فقرة كلام." },
  "rich-text": { label: "نص طويل", description: "كلام أطول." },
  list: { label: "قائمة", description: "قائمة نقاط." },
  button: { label: "زر", description: "زر واحد يدعو إلى إجراء." },
  testimonial: { label: "رأي عميل", description: "كلام عميل مع تقييم." },
  faq: { label: "أسئلة شائعة", description: "أسئلة وإجاباتها." },
  accordion: { label: "أكورديون", description: "صفوف تُفتح وتُغلق." },
  form: { label: "نموذج", description: "نموذج تواصل أو تسجيل." },
  image: { label: "صورة", description: "صورة واحدة، وممكن تبقى رابط." },
  gallery: { label: "معرض صور", description: "مجموعة صور في شبكة." },
  video: { label: "فيديو أو كود تضمين", description: "الصق رابط فيديو أو كود تضمين، أو ارفع ملف MP4." },
  embed: { label: "تضمين", description: "تضمين صفحة خارجية برابط." },
  "html-code": { label: "كود HTML", description: "كود HTML الخاص بك في هذا المكان من الصفحة. يعمل على دومين متجرك فقط." },
  map: { label: "خريطة", description: "اعرض عنوانك على الخريطة." },
  icon: { label: "أيقونة", description: "أيقونة زخرفية واحدة." },
  social: { label: "روابط التواصل", description: "روابط حساباتك على السوشيال ميديا." },
  html: { label: "كود HTML", description: "كود HTML و CSS الخاص بك، في إطار مستقل." },
  products: { label: "شبكة منتجات", description: "شبكة منتجات من الكتالوج." },
  offer: { label: "منتج واحد", description: "ركز على منتج واحد بزر شراء." },
  collections: { label: "المجموعات", description: "دع العميل يتصفح حسب المجموعة." },
  countdown: { label: "عداد تنازلي", description: "عداد يحمس على عرض لفترة محدودة." },
  cart: { label: "السلة", description: "محتويات سلة العميل." },
  divider: { label: "فاصل", description: "خط أفقي بين الأقسام." },
  spacer: { label: "مسافة", description: "مساحة فارغة بين الأقسام." },

  // الأقسام الجاهزة — تأتي بنص مبدئي تغيره أنت.
  "living-hero": { label: "واجهة متحركة", description: "شاشة افتتاحية تتحرك بهدوء بألوان متجرك." },
  "product-3d": { label: "منتج مجسم", description: "يدير العميل المنتج بإصبعه. يتطلب ملف ‎.glb‎." },
  "orbit-gallery": { label: "عرض دوار", description: "منتجات على أسطوانة دوارة بدل الشبكة العادية." },
  "scroll-story": { label: "قصة مع التمرير", description: "قبل وبعد، أو كيف يصنع، خطوة بخطوة مع التمرير." },
  "hero-trust": {
    label: "واجهة مع أسباب الثقة",
    description: "شاشة افتتاحية ومعها الأسباب التي تجعل العميل الجديد يثق بك.",
  },
  "living-hero-intro": {
    label: "واجهة متحركة بنص",
    description: "الشاشة الافتتاحية المتحركة، وفيها عنوان وسطر نصي وزر جاهزة.",
  },
  "hero-slideshow": {
    label: "عرض تلقائي للصور",
    description: "صورك بعرض الصفحة وتتبدل تلقائيًا، مع زر إيقاف وتشغيل ونقاط للتنقل.",
  },
  features: { label: "مميزاتك", description: "عنوان قصير والمميزات التي تريد أن يتذكرها العميل." },
  "why-us": {
    label: "لماذا تشتري منا",
    description: "إجابات عما يمنع العميل من الشراء، صف لكل تساؤل.",
  },
  "bundle-offer": { label: "عروض وباقات", description: "سطر عن الباقة، والمنتجات التي تتضمنها، وزر لباقي العروض." },
  "before-after": {
    label: "قبل وبعد",
    description: "خطوتان مع التمرير: الحال قبل وبعد. أضف صورة لكل منهما.",
  },
  "product-showcase-3d": {
    label: "عرض منتج مجسم",
    description: "عنوان وسطر نصي والمنتج الذي يديره العميل بإصبعه.",
  },
  "orbit-showcase": { label: "عرض دوار بعنوان", description: "عرض دوار للمنتجات على أسطوانة، وفوقه عنوان." },
  lookbook: { label: "كتالوج الإطلالات", description: "شبكة صور بعنوان، لمجموعة أو موسم." },
  "faq-cta": { label: "أسئلة شائعة مع خطوة تالية", description: "أسئلة وإجاباتها، ثم طريقة للتواصل معك بشأن باقي الأسئلة." },
  "flash-offer": { label: "عرض لفترة محدودة", description: "عداد تنازلي فوق شروط العرض وزر شراء." },
  "shipping-returns": {
    label: "الشحن والاستبدال",
    description: "أين تشحن، وكيف تستبدل، وماذا تقبل، بكلماتك أنت.",
  },
  "claims-strip": {
    label: "شريط عبارات متحرك",
    description: "سطر من العبارات القصيرة يتحرك عبر الصفحة ويتوقف عندما ينظر إليه العميل.",
  },
  comparison: {
    label: "جدول مقارنة",
    description: "عمودك بجانب البديل، صفًا بصف، بكلماتك أنت ودون ذكر أسماء.",
  },
  testimonials: {
    label: "آراء العملاء",
    description: "ثلاث بطاقات آراء فارغة. املأها بآراء عملاء حقيقيين لديك.",
  },

  // مكتبة الأقسام — أقسام موزعة على أعمدة، جاهزة لتضاف إلى الصفحة كما هي.
  "announcement-bar": {
    label: "شريط إعلان",
    description: "سطر واحد بلون علامتك أعلى الصفحة: عرض، أو ملاحظة عن الشحن، أو تاريخ.",
  },
  "hero-split": {
    label: "واجهة بصورة",
    description: "عنوان وسطر نصي وزر في جانب، وصورتك في الجانب الآخر.",
  },
  "hero-gallery": {
    label: "واجهة بصف صور",
    description: "جملة افتتاحية وزر في المنتصف، وتحتهما ثلاث صور من عندك.",
  },
  "cta-band": {
    label: "شريط دعوة للشراء",
    description: "شريط بلون علامتك: جملة واحدة، وسبب واحد، وزر واحد.",
  },
  bento: {
    label: "شبكة بينتو",
    description: "أربع بطاقات بمقاسين: صورة وسطر في كل منها، كما تعرض مواقع التطبيقات مميزاتها.",
  },
  "footer-links": {
    label: "روابط التذييل",
    description: "قائمتا روابط وحساباتك على وسائل التواصل جنبًا إلى جنب، لأسفل الصفحة.",
  },
  "feature-grid-3": {
    label: "ثلاث بطاقات مميزات",
    description: "ثلاث بطاقات، في كل منها أيقونة وعنوان قصير وسطر، وهو صف المميزات المعتاد.",
  },
  "feature-grid-4": {
    label: "أربع مميزات",
    description: "أربع نقاط قصيرة بعرض الصفحة، لكل منها أيقونة، في المنتصف.",
  },
  "image-text": {
    label: "صورة ونص",
    description: "صورتك في جانب، وعنوان ونص وزر في الجانب الآخر.",
  },
  "text-image": {
    label: "نص وصورة",
    description: "الاثنان نفسهما بالعكس: النص أولًا ثم الصورة. بدل بينهما على طول الصفحة.",
  },
  multirow: {
    label: "قصة متبادلة",
    description: "خطوتان أو ثلاث، صورة ونص في كل منها بالتناوب، كيف يصنع أو كيف يعمل، خطوة بخطوة.",
  },
  "related-products": {
    label: "منتجات أخرى قد تعجبك",
    description: "صف صغير تحت المحتوى الأساسي، منتجات مشابهة يراها العميل.",
  },
  "newsletter-banner": {
    label: "نشرة بريدية بصورة",
    description: "دعوة الاشتراك نفسها بجانب صورة، بدل أن تكون وحدها في المنتصف.",
  },
  "rich-text-band": {
    label: "شريط نص طويل",
    description: "عنوان فوق نص طويل: قصتك، أو طريقتك، أو وعدك للعميل.",
  },
  "faq-split": {
    label: "أسئلة شائعة في عمودين",
    description: "عنوان وسطر في جانب، والأسئلة وإجاباتها في الجانب الآخر.",
  },
  newsletter: {
    label: "نشرة بريدية",
    description: "دعوة في المنتصف ليبقى العميل على تواصل معك، وتحتها نموذج الاشتراك.",
  },
  "contact-map": {
    label: "تواصل مع خريطة",
    description: "نموذج التواصل بجانب عنوانك ورابطه على الخريطة.",
  },
  "trust-badges": {
    label: "علامات ثقة",
    description: "أربع رسائل طمأنة صغيرة في صف ضيق: الشحن، والاستبدال، والدفع، والدعم.",
  },
  "comparison-pitch": {
    label: "مقارنة بكلمة",
    description: "عنوان وزر بجانب جدول «لدينا» و«في مكان آخر».",
  },
  "pricing-tiers": {
    label: "باقات",
    description: "ثلاث بطاقات: اسم، وسطر، وما تتضمنه، وزر. الأسعار تكتبها أنت.",
  },
  "video-hero": {
    label: "افتتاحية بفيديو",
    description: "الفيديو الخاص بك أولًا، ثم عنوان وسطر وزر في المنتصف.",
  },
  "logo-strip": {
    label: "شريط شعارات",
    description: "صف هادئ من ست صور صغيرة — شركاء، أو نقاط بيع، أو صحافة — على شريط بلون الصفحة.",
  },
  collage: {
    label: "كولاج صور",
    description: "أربع صور في صفين بعروض مختلفة: واحدة عريضة بجانب أخرى ضيقة، ثم العكس.",
  },
  "stats-row": {
    label: "صف أرقام",
    description: "أربعة أرقام كبيرة وتحت كل منها كلمة: طلبات، سنوات، مدن. الأرقام تكتبها أنت.",
  },
  steps: {
    label: "كيف يعمل",
    description: "عنوان، ثم ثلاث خطوات مرقمة بعرض الصفحة.",
  },
  timeline: {
    label: "خط زمني",
    description: "عنوان، ثم محطاتك في قائمتين متجاورتين، الأقدم أولًا.",
  },
  team: {
    label: "الفريق",
    description: "ثلاثة أشخاص: صورة واسم وسطر لكل منهم. املأها من فريقك أنت.",
  },
  "testimonial-wall": {
    label: "جدار الآراء",
    description: "عنوان وثلاث بطاقات آراء فارغة متجاورة. املأها بآراء عملاء حقيقيين.",
  },
  "testimonial-spotlight": {
    label: "رأي واحد بارز",
    description: "كلمة عميل واحد، كبيرة في المنتصف على لون العلامة الفاتح. تبقى فارغة حتى تضيفها.",
  },
  "claims-band": {
    label: "شريط عبارات بعنوان",
    description: "عنوان في المنتصف فوق شريط العبارات القصيرة المتحرك.",
  },
  "process-story": {
    label: "كيف يصنع",
    description: "عنوان وسطر، ثم ثلاث خطوات مع التمرير. أضف صورة لكل منها.",
  },
  "collection-tiles": {
    label: "بلاطات المجموعات",
    description: "عنوان وسطر فوق مجموعاتك، بعرض واسع.",
  },
  "featured-product": {
    label: "منتج مميز",
    description: "منتج واحد بجانب أسباب شرائه وزر.",
  },
  "product-grid-intro": {
    label: "شبكة منتجات بمقدمة",
    description: "عنوان وسطر، ثم شبكة منتجاتك.",
  },
  "bundle-tiers": {
    label: "ثلاثة عروض",
    description: "ثلاثة منتجات متجاورة، لكل منها زر شراء. اختر منتجًا لكل عمود.",
  },
  "countdown-band": {
    label: "شريط العداد",
    description: "شريط داكن فيه اسم العرض والعداد وزر الشراء.",
  },
};

/** Keyed by SectionSettingSpec.key — section, column and row settings alike. */
const SECTION_SETTING_LABEL_AR: Record<string, string> = {
  background: "الخلفية",
  padding: "المسافة العلوية والسفلية",
  width: "عرض المحتوى",
  surface: "المظهر",
  align: "محاذاة النص",
  verticalAlign: "المكان الرأسي",
  gap: "المسافة بين الأعمدة",
};

/** Keyed "<settingKey>.<optionValue>". */
const SECTION_SETTING_OPTION_AR: Record<string, string> = {
  "background.none": "بدون",
  "background.paper": "لون الصفحة",
  "background.raised": "لون بارز",
  "background.primary-soft": "لون العلامة الفاتح",
  "background.primary": "لون العلامة",
  "background.ink": "داكن",
  "aspect.16:9": "عريض (16:9)",
  "aspect.9:16": "طولي (9:16)",
  "aspect.1:1": "مربع (1:1)",
  "aspect.4:3": "كلاسيكي (4:3)",
  "maxWidth.container": "متوسط",
  "maxWidth.full": "العرض الكامل",
  "padding.none": "بدون",
  "padding.tight": "ضيقة جدًا",
  "padding.compact": "ضيقة",
  "padding.normal": "عادية",
  "padding.roomy": "واسعة",
  "width.normal": "عادي",
  "width.wide": "عريض",
  "width.full": "بعرض الشاشة",
  "width.edge": "من الحافة إلى الحافة",
  "surface.none": "بدون",
  "surface.card": "بطاقة",
  "align.start": "من البداية",
  "align.center": "في المنتصف",
  "verticalAlign.start": "أعلى",
  "verticalAlign.center": "في المنتصف",
  "verticalAlign.end": "أسفل",
  "gap.tight": "ضيقة",
  "gap.normal": "عادية",
  "gap.loose": "واسعة",
};

/**
 * Keyed by BlockPreset.group. The six groups follow the order a merchant
 * actually builds a page in — opening, trust, catalogue, story, conversion,
 * then the raw utility blocks — rather than by implementation category.
 */
const GROUP_EN: Record<string, string> = {
  store: "Ready-made Store Sections",
  hero: "Main banner and announcements",
  trust: "Trust and reviews",
  commerce: "Products & Collections",
  story: "Features & Story",
  convert: "Questions and contact",
  basics: "Building Blocks",
};

const GROUP_AR: Record<string, string> = {
  store: "أقسام متجر جاهزة",
  hero: "الافتتاحية والإعلانات",
  trust: "الثقة والتقييمات",
  commerce: "المنتجات والمجموعات",
  story: "المميزات والقصة",
  convert: "الأسئلة والتواصل",
  basics: "عناصر أساسية",
};

// The builder elements added later (builderExtraBlocks.ts) bring their own Arabic.
Object.assign(ELEMENT_LABEL_AR, EXTRA_AR.elements);
Object.assign(FIELD_LABEL_AR, EXTRA_AR.fields);
Object.assign(FIELD_HINT_AR, EXTRA_AR.hints);
Object.assign(OPTION_LABEL_AR, EXTRA_AR.options);
Object.assign(PRESET_AR, EXTRA_AR.presets);
// The full-width showcase bands (showcaseBlocks.ts).
Object.assign(PRESET_AR, {
  "showcase-hero-slider": { label: SHOWCASE_LABEL_AR.hero_slider, description: "صور بعرض الصفحة تتبدل واحدة بعد الأخرى، ولكل صورة زرها." },
  "showcase-category-tiles": { label: SHOWCASE_LABEL_AR.category_tiles, description: "صور مربعة لأقسام متجرك تحت عنوان واحد." },
  "showcase-trust-strip": { label: SHOWCASE_LABEL_AR.trust_strip, description: "أربعة أسباب للثقة بك، كل سبب في بطاقة." },
  "showcase-bundle-cards": { label: SHOWCASE_LABEL_AR.bundle_cards, description: "منتجات مجموعة في بطاقات صغيرة مناسبة للهاتف." },
  "showcase-need-picker": { label: SHOWCASE_LABEL_AR.need_picker, description: "تبويبات يختار منها المتسوق احتياجه، ولكل احتياج منتج." },
  "showcase-product-rail": { label: SHOWCASE_LABEL_AR.product_rail, description: "منتجات مجموعة تتحرك أمام المتسوق تلقائيًا." },
  "showcase-video-reels": { label: SHOWCASE_LABEL_AR.video_reels, description: "مقاطع طولية متجاورة، مع المنتج الظاهر في كل مقطع." },
  "showcase-product-shelf": { label: SHOWCASE_LABEL_AR.product_shelf, description: "مجموعة منتجات في صف واحد بأسهم ونقاط." },
  "showcase-product-cards": { label: SHOWCASE_LABEL_AR.product_cards, description: "مجموعة منتجات في شبكة بطاقات مع زر الإضافة إلى السلة." },
  "showcase-image-banner": { label: SHOWCASE_LABEL_AR.image_banner, description: "صورة عريضة فوقها عنوان وسطر وزر." },
} satisfies Record<string, { label: string; description: string }>);
// Bands in the look of an imported template (xsBlocks.ts).
Object.assign(PRESET_AR, XS_PRESET_AR);
for (const [key, value] of Object.entries(XS_FIELD_AR)) FIELD_LABEL_AR[key] ??= value;
// The bands' content fields, filed under each band's type: a plain key for all of them, `type.key` for one.
for (const [key, value] of Object.entries(XS_CONTENT_AR)) if (key.includes(".")) FIELD_LABEL_AR[key] = value;
for (const type of XS_TYPES) for (const [key, value] of Object.entries(XS_CONTENT_AR)) if (!key.includes(".")) FIELD_LABEL_AR[`${type}.${key}`] ??= value;
// A hint is looked up by element type, so each xs band gets its own entry for the shared ones.
for (const type of XS_TYPES) for (const [key, value] of Object.entries(XS_HINT_AR)) FIELD_HINT_AR[key.includes(".") ? key : `${type}.${key}`] ??= value;
for (const [key, value] of Object.entries(XS_OPTION_AR)) OPTION_LABEL_AR[key] ??= value;
Object.assign(SECTION_SETTING_LABEL_AR, EXTRA_AR.sectionLabels);
Object.assign(SECTION_SETTING_OPTION_AR, EXTRA_AR.sectionOptions);

export function elementLabel(type: PageElementType, fallback: string, locale: EditorLocale): string {
  return locale === "ar" ? (ELEMENT_LABEL_AR[type] ?? fallback) : inLanguage(fallback);
}

/**
 * An element's name where it already sits on the merchant's page (the section list, the inspector, the
 * preview's tag): an imported template's band without the «(template look)» that tells it apart from
 * Zimos's own blocks in the library, where elementLabel keeps it.
 */
export function elementName(type: PageElementType, fallback: string, locale: EditorLocale): string {
  const name = elementLabel(type, fallback, locale);
  return /\((?:template look|شكل قالب)\)$/u.test(locale === "ar" ? name : fallback) ? name.replace(/\s*[(（][^()（）]*[)）]$/u, "") : name;
}

export function fieldLabel(
  type: PageElementType,
  key: string,
  fallback: string,
  locale: EditorLocale
): string {
  if (locale !== "ar") return inLanguage(fallback);
  return FIELD_LABEL_AR[`${type}.${key}`] ?? FIELD_LABEL_AR[key] ?? fallback;
}

export function fieldHint(
  type: PageElementType,
  key: string,
  fallback: string | undefined,
  locale: EditorLocale
): string | undefined {
  if (locale !== "ar" || fallback === undefined) return inLanguage(fallback);
  return FIELD_HINT_AR[`${type}.${key}`] ?? fallback;
}

export function optionLabel(key: string, value: string, fallback: string, locale: EditorLocale): string {
  return locale === "ar" ? (OPTION_LABEL_AR[`${key}.${value}`] ?? fallback) : inLanguage(fallback);
}

export function presetText(
  key: string,
  fallback: { label: string; description: string },
  locale: EditorLocale
): { label: string; description: string } {
  return locale === "ar" ? (PRESET_AR[key] ?? fallback) : inLanguage(fallback);
}

export function sectionSettingLabel(key: string, fallback: string, locale: EditorLocale): string {
  return locale === "ar" ? (SECTION_SETTING_LABEL_AR[key] ?? fallback) : inLanguage(fallback);
}

export function sectionSettingOption(
  key: string,
  value: string,
  fallback: string,
  locale: EditorLocale
): string {
  return locale === "ar" ? (SECTION_SETTING_OPTION_AR[`${key}.${value}`] ?? fallback) : inLanguage(fallback);
}

export function groupLabel(group: string, locale: EditorLocale): string {
  return (locale === "ar" ? GROUP_AR[group] : inLanguage(GROUP_EN[group])) ?? group;
}
