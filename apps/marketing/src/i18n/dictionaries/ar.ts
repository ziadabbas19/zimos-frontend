import type { Dictionary } from "../dictionary";

/**
 * Modern Standard Arabic without diacritics (owner, 2026-10-22): words are
 * chosen so they read unambiguously without tashkeel — "تم تسليمه", not
 * "مسلم"; "يتم تفعيل", not "يفعل".
 */
export const ar: Dictionary = {
  brand: {
    name: "ZIMOS",
    limits: "تجارة بلا حدود",
    limitsLatin: "Commerce Without Limits",
    loop: "أنشئ متجرك، بع بثقة، وكبر أرباحك.",
    loopLatin: "Build. Sell. Grow.",
    tomorrow: "تجارة لغد أكثر إشراقا.",
  },

  nav: {
    skipToContent: "انتقل إلى المحتوى",
    homeAria: "الصفحة الرئيسية لـ ZIMOS",
    primaryLabel: "القائمة الرئيسية",
    platform: "المحرر",
    templates: "القوالب",
    integrations: "التكاملات",
    features: "المزايا",
    pricing: "الأسعار",
    switchLanguage: "English",
    switchLanguageAria: "تغيير اللغة إلى الإنجليزية",
    languageLabel: "اللغة",
    themeLabel: "المظهر",
    switchToDark: "التبديل إلى الوضع الداكن",
    switchToLight: "التبديل إلى الوضع الفاتح",
    openMenu: "فتح القائمة",
    closeMenu: "إغلاق القائمة",
    signIn: "تسجيل الدخول",
    createStore: "أنشئ متجرك",
  },

  pricing: {
    pageTitle: "الأسعار والخطط — Zimos",
    pageDescription:
      "خطط Zimos وأسعارها: اشتراك شهري أو سنوي في منصة إنشاء متجرك الإلكتروني وإدارته، مع الحدود والمزايا لكل خطة.",
    pageHeading: "الخطط والأسعار",
    pageIntro:
      "ZIMOS منصة إلكترونية لإنشاء المتاجر وإدارتها. تشترك شهريا أو سنويا، في الخطة التي تناسب متجرك.",
    pageIntroPerOrder:
      "ZIMOS منصة إلكترونية لإنشاء المتاجر وإدارتها. تشترك شهريا أو سنويا في الخطة التي تناسب متجرك، أو تدفع عن كل طلب دون اشتراك.",
    billingCycle: "دورة الفوترة",
    monthly: "شهري",
    yearly: "سنوي",
    yearlyMonths: "ادفع {months} واستخدم\u00a012",
    yearlySave: "وفر حتى {amount}",
    perMonth: "شهريا لكل متجر",
    perYear: "سنويا لكل متجر",
    orYearly: "أو {year} لسنة كاملة",
    yearlyMonth: "نحو {month} شهريا",
    yearlySaving: "توفر {amount}",
    free: "مجانا",
    trial: "فترة تجريبية مجانية: {days}",
    suits: {
      solo: "لمتجر تديره بنفسك",
      team: "لمتجر يعمل فيه فريق",
      group: "لشركة لديها أكثر من متجر",
    },
    orders: "الطلبات كل شهر",
    funnels: "مسارات جديدة كل شهر",
    stores: "عدد المتاجر في حسابك",
    storesNote: "ولكل متجر اشتراكه",
    unlimited: "غير محدود",
    includes: "تشمل الخطة",
    includesMore: "كل ما في {plan}، إضافة إلى",
    details: "ما تشمله خطة {plan}",
    cta: "اختر {plan}",
    everyPlan: [
      "القوالب ومحرر المتجر",
      "الطلبات وقائمة التأكيد",
      "الشحن وتتبع الشحنات",
      "أكواد الخصم",
      "تقارير المبيعات والأرباح",
    ],
    features: {
      custom_domain: "نطاق خاص بك",
      funnels: "مسارات البيع",
      whatsapp_confirmation: "تأكيد الطلبات عبر واتساب",
      abandoned_cart: "متابعة الطلبات المفقودة",
      multi_warehouse: "مستودعات متعددة",
      api_access: "واجهة API وWebhooks",
      staff_accounts: "حسابات الفريق",
      advanced_analytics: "تقارير الزيارات ومصادرها",
      visitor_insights: "تفاصيل كل زيارة",
      remove_branding: "متجرك دون علامة ZIMOS",
      priority_support: "أولوية في الدعم",
      loyalty: "نقاط الولاء",
      reviews: "تقييمات المنتجات والمتجر",
      about_gallery: "معرض صور في صفحة «من نحن»",
      combos: "باقات المنتجات",
      cart_rewards: "مكافآت السلة",
      email_campaigns: "حملات البريد الإلكتروني",
      advanced_coupons: "كوبونات متقدمة",
    },
    featureNotes: { funnels: "صفحة هبوط، ونموذج طلب، وعرض، وصفحة شكر" },
    onPlans: "ضمن {plans}",
    compare: {
      heading: "مقارنة الخطط",
      line: "ما تحصل عليه",
      monthPrice: "السعر بالدفع الشهري",
      yearPrice: "السعر بالدفع السنوي",
      yes: "ضمن الخطة",
      no: "ليست في الخطة",
    },
    payment: "تدفع بتحويل يدوي عبر إنستاباي أو محفظة إلكترونية، والاسترجاع وفق",
    refundLink: "سياسة الاسترجاع",
    seeAll: "قارن الخطط واحسب تكلفة طلباتك",
    comingSoon: "ستتوفر الأسعار قريبا.",
    comingSoonBody: "نضع اللمسات الأخيرة على خططنا. أنشئ حسابك الآن وسنعرض لك الخطط فور نشرها.",
    comingSoonCta: "أنشئ حسابك",
    payPerOrder: {
      name: "الدفع لكل طلب",
      lead: "دون اشتراك. تدفع عن الطلبات التي تصلك فقط.",
      perOrder: "عن كل طلب",
      freeOrders: "أول {orders} مجانا",
      stepsLabel: "كيف يعمل",
      topUp: { title: "تضيف رصيدا", body: "عبر إنستاباي أو محفظة إلكترونية، بداية من {least}، ولا تنتهي صلاحيته." },
      charge: {
        title: "يصلك طلب",
        body: {
          confirmation: "نخصم رسومه من رصيدك عندما تؤكده.",
          arrival: "نخصم رسومه من رصيدك، سواء أكدته أم\u00a0لا.",
          placement: "نخصم رسومه من رصيدك، ونردها إليه إذا تم إلغاء الطلب قبل شحنه.",
        },
      },
      empty: {
        title: "ينتهي الرصيد",
        body: "تصلك الطلبات كالمعتاد، وتظل بيانات العميل مخفية حتى تضيف رصيدا.",
      },
      under: "أقل من {n} في الشهر؟ تكلفته أقل من {plan}.",
      cta: "ابدأ بالدفع لكل طلب",
      howToChoose: "بعد إنشاء حسابك، اختره من قسم «خطتي» في لوحة التحكم.",
      cost: {
        heading: "ما تدفعه في الشهر",
        orders: "عدد الطلبات في الشهر",
        barsLabel: "التكلفة في الشهر",
        note: "هذه مقارنة بالسعر وحده، وما تحصل عليه يختلف من خطة إلى أخرى.",
      },
      faq: {
        heading: "أسئلة عن الدفع لكل طلب",
        afterFreeQuestion: "ماذا يحدث بعد انتهاء الطلبات المجانية؟",
        afterFreeAnswer: "بعد أول {orders}، نخصم {fee} عن كل طلب من رصيدك المدفوع مسبقا. يمكنك شحن رصيدك من لوحة التحكم في أي وقت.",
        whenQuestion: "متى نخصم رسوم الطلب؟",
        whenTaken: {
          confirmation:
            "عند تأكيد الطلب، أو عند وصول المبلغ إذا دفع العميل إلكترونيا، وليس عند وصول الطلب. لا رسوم على طلب تم إلغاؤه قبل تأكيده، وبعد تأكيده لا نرد رسومه إذا تم إلغاؤه أو إرجاعه.",
          arrival:
            "عند وصول الطلب إلى متجرك، سواء أكدته أم لا. وإذا دفع العميل إلكترونيا، نخصمها عند وصول المبلغ. ولا نرد الرسوم إذا تم رفض الطلب أو إلغاؤه أو إرجاعه.",
          placement: "عند وصول الطلب إلى متجرك. وإذا تم إلغاؤه أو رفضه قبل شحنه، نرد الرسوم إلى رصيدك.",
        },
        expiryQuestion: "هل ينتهي رصيدي؟",
        expiryAnswer: "لا. رصيدك لا تنتهي صلاحيته ولا يقل بمرور الوقت.",
        chooseQuestion: "كيف أختار الدفع لكل طلب؟",
        chooseAnswer: "أنشئ حسابك، ثم اختر الدفع لكل طلب من قسم «خطتي» في لوحة التحكم.",
      },
    },
  },

  service: {
    heading: "ما الذي تدفع مقابله",
    body:
      "ZIMOS برنامج تستخدمه عبر الإنترنت: تنشئ عليه متجرك وتديره، وتدفع اشتراكا شهريا أو سنويا مقابل استخدام المنصة. نحن لا نبيع منتجات ولسنا طرفا في مبيعاتك؛ أنت تبيع لعملائك.",
    bodyWithPayPerOrder:
      "ZIMOS برنامج تستخدمه عبر الإنترنت: تنشئ عليه متجرك وتديره، وتدفع مقابل استخدام المنصة اشتراكا شهريا أو سنويا، أو رسوما على كل طلب من رصيد مدفوع مسبقا. نحن لا نبيع منتجات ولسنا طرفا في مبيعاتك؛ أنت تبيع لعملائك.",
    points: [
      {
        title: "ما تشتريه",
        body: "اشتراك في منصة ZIMOS، شهري أو سنوي.",
        withPayPerOrder: "اشتراك في منصة ZIMOS، شهري أو سنوي، أو الدفع لكل طلب من رصيد مدفوع مسبقا.",
      },
      { title: "ما يشمله", body: "متجرك وموقعه، ومسارات البيع، وإدارة الطلبات، ومزايا خطتك." },
      {
        title: "طريقة الدفع",
        body: "حاليا بالتحويل اليدوي، ويتم تفعيل الاشتراك بعد التحقق من الدفع.",
        withPayPerOrder: "حاليا بالتحويل اليدوي، ويتم تفعيل الاشتراك أو إضافة الرصيد بعد التحقق من الدفع.",
      },
      { title: "بياناتك ملك لك", body: "يمكنك تصدير طلباتك وعملائك من لوحة التحكم في أي وقت." },
    ],
  },

  legal: {
    lastUpdated: "آخر تحديث: {date}",
    contactHeading: "بيانات التواصل",
    email: "البريد الإلكتروني",
    phone: "الهاتف",
    address: "العنوان",
    hours: "ساعات العمل",
    entityHeading: "الكيان القانوني",
    legalName: "الاسم",
    registration: "السجل التجاري",
    taxRegistration: "رقم التسجيل الضريبي",
    relatedHeading: "صفحات ذات صلة",
    socialHeading: "تابعنا وتواصل معنا",
  },

  credits: {
    title: "الشكر والتراخيص",
    description: "القوالب والأيقونات والخطوط المجانية التي يستخدمها موقع Zimos، وتراخيصها.",
    intro: "يستخدم موقع ZIMOS تصميمات وأيقونات وخطوطا مجانية، ونشكر من صنعوها. هذه قائمتها مع تراخيصها.",
    templatesHeading: "تصميمات المتاجر",
    templatesLead: "تصميمات المتاجر في هذا الموقع مقتبسة من قوالب مجانية:",
    resourcesHeading: "الأيقونات والخطوط",
  },

  footer: {
    navLabel: "روابط الموقع",
    groups: [
      {
        title: "المنصة",
        links: [
          { label: "المزايا", href: "/features" },
          { label: "القوالب", href: "#templates" },
          { label: "الأسعار", href: "/pricing" },
          { label: "الربط مع الأدوات", href: "#integrations" },
          { label: "البيانات والفريق", href: "#security" },
        ],
      },
      {
        title: "الموارد",
        links: [
          { label: "الأسئلة الشائعة", href: "#faq" },
          { label: "خطوات البداية", href: "#start" },
          { label: "لوحة التحكم", href: "#dashboard" },
          { label: "توثيق API", href: "https://api.zimos.co/public-docs/" },
        ],
      },
      {
        title: "الشركة",
        links: [
          { label: "عن ZIMOS", href: "/pricing#service" },
          { label: "تواصل معنا", href: "/contact" },
        ],
      },
      {
        title: "القانونية",
        links: [
          { label: "شروط الاستخدام", href: "/terms" },
          { label: "سياسة الخصوصية", href: "/privacy" },
          { label: "سياسة الاسترجاع", href: "/refund-policy" },
          { label: "الشكر والتراخيص", href: "/credits" },
        ],
      },
    ],
    rights: "جميع الحقوق محفوظة.",
    registration: "السجل التجاري",
    taxRegistration: "رقم التسجيل الضريبي",
  },
};
