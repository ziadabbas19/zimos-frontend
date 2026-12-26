import { textIn, ARABIC_INTL, type Locale } from "@/i18n/LocaleContext";
import { dateFormat } from "@/lib/dates";
import { HELP_GAME_ENABLED } from "@/lib/features";
import { oneSlip } from "./helpMatch";
import { foldText } from "./helpTopics";

/**
 * The conversation itself: good morning, how are you, thanks, a laugh, a bad
 * day. Merchants greet before they ask ("مساء الخير، ازاي اضيف منتج؟"), so what
 * is said here is taken off the two ends of the message and the question that
 * is left goes to the answers (helpReplies.ts, helpTopics.ts, helpFacts.ts).
 *
 * Unlike the rest of the dashboard, the Arabic here is Egyptian: it is how
 * the merchant greeted, and a greeting is answered in kind. Nothing here says
 * a number or a step: those come from the store and from the guides.
 */

type Text = Record<Locale, string>;

interface Talk {
  id: string;
  /** What is said, in both languages, in Egyptian and in Latin letters: whole phrases, "|" between them. */
  said: string;
  /** The answers, taken in turn so the same one is not read twice in a row. `{name}` is ", Amr" or nothing, `{now}` the day and the hour. */
  answers: Text[];
  /** Said first when a question came with it; without one, only the question is answered. */
  brief?: Text;
  /** Heard only when it is the whole message: these words also open questions. */
  alone?: boolean;
}

const TALK: readonly Talk[] = [
  {
    id: "morning",
    said: "صباح الخير|صباح النور|صباح الفل|صباح الورد|صباح العسل|صباحو|صباح الخيرات|يسعد صباحك|good morning|morning|gm|sabah el kheir|saba7 el5er|sabah elkher",
    brief: { en: "Good morning{name}! ☀️", ar: "صباح النور{name} ☀️" },
    answers: [
      { en: "Good morning{name}! ☀️ How are you today? Shall we see how the store is doing?", ar: "صباح النور{name} ☀️ أخبارك إيه النهارده؟ نشوف المتجر عامل إيه؟" },
      { en: "A lovely morning to you{name} 🌸 I'm ready when you are. What do we start with?", ar: "صباح الفل{name} 🌸 جاهز معاك. نبدأ بإيه النهارده؟" },
    ],
  },
  {
    id: "evening",
    said: "مساء الخير|مساء النور|مساء الفل|مساء الورد|مساء العسل|مساءو|مسا الخير|مسا النور|good evening|good afternoon|evening|masa el kheir|masa2 el5er|masaa elkher",
    brief: { en: "Good evening{name}! 🌙", ar: "مساء النور{name} 🌙" },
    answers: [
      { en: "Good evening{name}! 🌙 How are you? How did the day go?", ar: "مساء النور{name} 🌙 ازيك؟ اليوم كان عامل إيه معاك؟" },
      { en: "Good evening{name} ✨ I'm here. Shall we look at today's sales?", ar: "مساء الفل{name} ✨ أنا معاك. نبص على مبيعات النهارده؟" },
    ],
  },
  {
    id: "salam",
    said: "السلام عليكم ورحمه الله وبركاته|السلام عليكم ورحمه الله|السلام عليكم|سلام عليكم|سلامو عليكو|سلامو عليكم|salam alaikum|salamo alaykom|assalamu alaikum|salam alikom",
    brief: { en: "Wa alaikum assalam{name}! 👋", ar: "وعليكم السلام ورحمة الله{name} 👋" },
    answers: [
      { en: "Wa alaikum assalam{name}! 👋 How are you? What can I do for you?", ar: "وعليكم السلام ورحمة الله وبركاته{name} 👋 نوّرت! أقدر أساعد في إيه؟" },
      { en: "Wa alaikum assalam{name} 🤍 I'm listening.", ar: "وعليكم السلام{name} 🤍 أنا سامعك." },
    ],
  },
  {
    id: "hello",
    said: "اهلا|اهلا وسهلا|اهلين|اهلا بيك|هاي|هلو|هالو|الو|مرحبا|مرحب|هلا|سلام|يا هلا|hi|hey|hello|hello there|hi there|hii|yo|ahlan|hola|bonjour",
    brief: { en: "Hello{name}! 👋", ar: "أهلًا{name} 👋" },
    answers: [
      { en: "Hello{name}! 👋 How are you? Ask me anything about your store, or just say hi 😄", ar: "أهلًا أهلًا{name} 👋 ازيك؟ اسألني عن أي حاجة في متجرك، أو حتى ندردش 😄" },
      { en: "Hey{name}! 😊 Good to see you. What are we working on?", ar: "يا أهلًا{name} 😊 نوّرت. هنشتغل على إيه؟" },
    ],
  },
  {
    id: "how-are-you",
    said:
      "ازيك|ازيكم|ازايك|ازيك عامل ايه|عامل ايه|عامله ايه|عاملين ايه|عامل اي|عامله اي|اخبارك|اخبارك ايه|اخبارك اي|ايه اخبارك|ايه الاخبار|اي الاخبار|الاخبار ايه|كيف حالك|كيفك|شلونك|شو اخبارك|انت كويس|كويس انت|انت بخير|عامل ايه النهارده|ايه الدنيا|الدنيا ايه|الدنيا عامله ايه|ايه النظام|" +
      "how are you|how are you doing|how are you today|how r u|how is it going|how s it going|what s up|whats up|sup|wassup|are you ok|ezayak|ezayek|ezayk|3amel eh|amel eh|akhbarak eh|a5barak eh",
    brief: { en: "All good here, thanks! 😊", ar: "أنا تمام الحمد لله 😊" },
    answers: [
      { en: "I'm doing great, thanks for asking! 😊 And you? How is the selling going?", ar: "أنا زي الفل، تسلم على السؤال 😊 وأخبارك إيه؟ والبيع ماشي إزاي؟" },
      { en: "Great, and better now that you're here 😄 Is everything fine at the store?", ar: "الحمد لله تمام، وبقيت أحسن لما شوفتك 😄 كله تمام في المتجر؟" },
      { en: "Full battery 🔋😄 How about you? Is there something I can take off your plate?", ar: "البطارية 100% 🔋😄 وأخبارك إيه؟ فيه حاجة أشيلها عنك؟" },
    ],
  },
  {
    id: "fine",
    alone: true,
    said:
      "الحمد لله|الحمدلله|الحمد لله تمام|الحمدلله تمام|الحمد لله بخير|انا كويس|انا كويسه|كويس|كويسه|كويس الحمد لله|بخير|بخير الحمد لله|انا بخير|تمام الحمد لله|انا تمام|زي الفل|كله تمام|كله تمام الحمد لله|ماشي الحال|نحمد الله|" +
      "i am fine|i m fine|fine|i am good|i m good|good|doing well|all good|not bad|great",
    answers: [
      { en: "Glad to hear it! 🙌 So, what shall we do today?", ar: "الحمد لله، يا رب دايمًا 🙌 طيب نعمل إيه النهارده؟" },
      { en: "Wonderful 😊 I'm here if you need anything.", ar: "يا رب دايمًا بخير 😊 أنا هنا لو احتجت أي حاجة." },
    ],
  },
  {
    id: "thanks",
    said:
      "شكرا|شكرا جدا|شكرا ليك|شكرا جزيلا|الف شكر|متشكر|متشكره|متشكر جدا|متشكرين|تسلم|تسلم ايدك|تسلمي|تسلم يا رب|الله يخليك|ربنا يخليك|ربنا يكرمك|ربنا يبارك فيك|بارك الله فيك|جزاك الله خيرا|جزاك الله كل خير|كتر خيرك|ميرسي|مرسي|عاش|" +
      "thanks|thank you|thank you so much|thank you very much|thanks a lot|many thanks|thx|ty|cheers|merci|shokran|shukran|tslm|teslam",
    answers: [
      { en: "You're welcome{name}! 🤍 If anything else comes up, I'm right here.", ar: "العفو{name} 🤍 تحت أمرك في أي وقت." },
      { en: "Any time! 😊 That's what I'm here for.", ar: "على إيه بس 😊 أنا هنا عشان كده." },
      { en: "My pleasure 🌹 Anything else?", ar: "ده واجب 🌹 فيه حاجة تانية؟" },
    ],
  },
  {
    id: "praise",
    alone: true,
    said:
      "برافو|برافو عليك|جامد|جامد جدا|انت جامد|جامده|حلو|حلو اوي|حلو قوي|حلوه|ممتاز|عظيم|رائع|جميل|جميل جدا|انت جميل|شاطر|انت شاطر|الله ينور|الله عليك|انت عظيم|انت ذكي|انت ممتاز|ايه الحلاوه دي|ايه الجمال ده|بحبك|بحبك اوي|انا بحبك|" +
      "bravo|well done|good job|nice|awesome|amazing|perfect|excellent|cool|you are great|you re great|you are smart|you are the best|love you|i love you|love it|wow",
    answers: [
      { en: "You're making me blush ☺️ Thank you{name}!", ar: "كسفتني والله ☺️ تسلم{name}!" },
      { en: "That made my day 🥰 Now let's make it a good day for your sales too.", ar: "كلمة حلوة منك تعمل اليوم 🥰 يلا نخليه يوم حلو للمبيعات كمان." },
    ],
  },
  {
    id: "ok",
    alone: true,
    said: "تمام|ماشي|اوك|اوكي|اوكيه|حاضر|طيب|طب|تمام اوي|فهمت|فهمتك|خلاص|خلاص تمام|مفهوم|تم|معلش|ولا يهمك|ok|okay|k|alright|got it|understood|i see|done|sure|fine then",
    answers: [
      { en: "Great 👌 Anything else?", ar: "تمام 👌 فيه حاجة تانية؟" },
      { en: "Perfect 👍 I'm here when you need me.", ar: "عظيم 👍 وأنا موجود لو احتجت حاجة." },
    ],
  },
  {
    id: "yes",
    alone: true,
    said: "اه|ايوه|ايوا|اه طبعا|نعم|اكيد|طبعا|يله|يلا|يلا بينا|يله بينا|yes|yeah|yep|yup|of course|let s go|go ahead|aywa",
    answers: [
      { en: "Let's go! 🚀 Which one first?", ar: "يلا بينا 🚀 نبدأ بأنهي واحدة؟" },
      { en: "I'm with you 💪 Pick one, or write what you need.", ar: "معاك 💪 اختار من دول، أو اكتب اللي عايزه." },
    ],
  },
  {
    id: "no",
    alone: true,
    said: "لا|لا شكرا|لاء|لأ|لا خلاص|لا كده تمام|مش عايز حاجه|ولا حاجه|no|nope|nah|no thanks|no thank you|nothing|la",
    answers: [
      { en: "All right 😊 I'm here any time you need me.", ar: "ولا يهمك 😊 أنا موجود وقت ما تحتاجني." },
      { en: "No problem 👌 Good luck with your sales!", ar: "تمام 👌 ربنا يرزقك ببيع حلو!" },
    ],
  },
  {
    id: "laugh",
    alone: true,
    said: "ه|هه|هاها|ها|ضحكتني|موتني من الضحك|ha|haha|hahaha|hehe|lol|lmao|xd",
    answers: [
      { en: "😂 I like seeing you laugh. So, back to work or one more joke?", ar: "😂 يدوم الضحك يا رب. نرجع للشغل ولا نكتة كمان؟" },
      { en: "Haha 😄 A happy merchant sells better.", ar: "هههه 😄 التاجر الرايق بيبيع أكتر." },
    ],
  },
  {
    id: "joke",
    said: "قولي نكته|قول نكته|قوللي نكته|احكيلي نكته|احكي نكته|نكته|نكته كمان|عايز نكته|ضحكني|عايز اضحك|هزر معايا|tell me a joke|say a joke|joke|another joke|one more joke|make me laugh|a joke",
    answers: [
      { en: "A customer asked: \"Is the size good?\" The seller said: \"Excellent.\" The customer said: \"And the colour?\" He said: \"Also size L.\" 😂", ar: "عميل سأل: المقاس مظبوط؟ البايع قال: مظبوط جدًا. العميل قال: واللون؟ قال: برضه لارج 😂" },
      { en: "The courier called: \"I'm under the building.\" The customer said: \"Which building?\" He said: \"You tell me!\" 🛵😂", ar: "المندوب اتصل: أنا تحت العمارة. العميل قال: أنهي عمارة؟ قال: ما أنا متصل أسألك! 🛵😂" },
      { en: "Why did the shopping cart go to the doctor? Because everyone keeps abandoning it 🛒💔", ar: "السلة راحت لدكتور نفسي، قالها: مالك؟ قالت: كلهم بيسيبوني قبل الدفع 🛒💔" },
      { en: "A customer wrote: \"Last price?\" The seller wrote it. He answered: \"And the price after the last?\" 😅", ar: "عميل كتب: آخر سعر كام؟ البايع رد عليه. قاله: طب والسعر اللي بعد الآخر؟ 😅" },
    ],
  },
  {
    // Before "tired": who is only bored is offered a game, while there is one to offer.
    id: "game",
    alone: true,
    said:
      "العب|لعبه|عايز العب|عاوز العب|عايز لعبه|عاوز لعبه|عندك لعبه|عندك العاب|رشحلي لعبه|يلا نلعب|نلعب|تعالي نلعب|العب لعبه سريعه|زهقان|زهقانه|انا زهقان|انا زهقانه|حاسس بملل|ملل|" +
      "play|game|play a game|let s play|i want to play|play a quick game|do you have a game|bored|i am bored|i m bored",
    answers: [
      { en: "Let's play! 🎮 I run along the sales line: you make me jump over the returned parcels, and I pick up the orders.", ar: "يلا نلعب! 🎮 أنا هجري على خط المبيعات، وانت تنططني فوق المرتجعات وأنا ألمّ الأوردرات." },
      { en: "A two-minute break never hurt a store 😄 One button: the space bar, or a tap. Let's see how far we get.", ar: "بريك دقيقتين مش هيضر المتجر 😄 زرار واحد بس: المسطرة أو لمسة على الشاشة. وريني هنوصل لحد فين." },
    ],
  },
  {
    id: "tired",
    alone: true,
    said:
      "انا تعبان|انا تعبانه|تعبان|تعبانه|تعبت|انا زهقان|زهقان|زهقانه|انا زعلان|زعلان|زعلانه|مضايق|مضايقه|مخنوق|مخنوقه|متضايق|محبط|محبطه|يوم صعب|مليش نفس|انا مرهق|" +
      "i am tired|i m tired|tired|i am sad|i m sad|sad|exhausted|bored|i am bored|i m bored|frustrated|bad day|stressed",
    answers: [
      { en: "Sorry to hear that 🤍 Take a short break and a cup of tea ☕ Tell me one thing to make easier for you when you're back.", ar: "ألف سلامة 🤍 خد نفس وكوباية شاي ☕ ولما ترجع قولي حاجة واحدة أسهّلها عليك." },
      { en: "Hard days pass 🌤️ Every store you look up to had days like this. Shall we do one small thing together now?", ar: "الأيام الصعبة بتعدي 🌤️ وكل متجر كبير عدّى بأيام زي دي. نعمل حاجة صغيرة سوا دلوقتي؟" },
    ],
  },
  {
    id: "motivate",
    said: "شجعني|حمسني|عايز حماس|قولي حاجه حلوه|قول حاجه حلوه|ادعيلي|ادعي لي|دعواتك|motivate me|cheer me up|say something nice|encourage me|wish me luck",
    answers: [
      { en: "You built a store out of an idea: that's the hard part, and it's done 💪 One order, one happy customer at a time.", ar: "انت عملت متجر من فكرة، ودي أصعب خطوة وعدّت 💪 الباقي أوردر ورا أوردر، وعميل مبسوط ورا عميل." },
      { en: "May today bring you orders that all get delivered 🤲✨", ar: "ربنا يرزقك برزق واسع وأوردرات كلها تتسلّم 🤲✨" },
    ],
  },
  {
    id: "sorry",
    alone: true,
    said: "اسف|اسفه|انا اسف|انا اسفه|سوري|متزعلش|متزعلش مني|حقك عليا|sorry|i am sorry|i m sorry|my bad|excuse me",
    answers: [{ en: "No need at all 😊 We're good. How can I help?", ar: "ولا يهمك خالص 😊 مفيش حاجة تزعل. أساعد في إيه؟" }],
  },
  {
    id: "insult",
    alone: true,
    said: "غبي|انت غبي|يا غبي|حمار|انت حمار|متخلف|انت متخلف|فاشل|انت فاشل|زباله|وحش|انت وحش|مبتفهمش|انت مبتفهمش|مش بتفهم|stupid|you are stupid|idiot|dumb|you suck|useless bot|you are useless|bad bot",
    answers: [
      { en: "I deserve that if I let you down 😅 Write what you need in other words, or name the page, and I'll do better.", ar: "حقك عليا لو ما أفدتكش 😅 اكتبلي اللي عايزه بكلام تاني، أو اسم الصفحة، وهركز أكتر." },
      { en: "Let me make up for it 🙏 What were you looking for?", ar: "خليني أعوّضها 🙏 كنت بتدور على إيه؟" },
    ],
  },
  {
    id: "who",
    said: "انت مين|مين انت|انت ايه|مين معايا|اسمك ايه|انت اسمك ايه|ايه اسمك|مين حضرتك|عرفني بنفسك|عرفني بيك|who are you|what are you|what is your name|what s your name|your name|introduce yourself|enta meen|esmak eh",
    answers: [
      {
        en: "I'm the Zimos assistant 🤖💚 I know every page of your dashboard and I can read your store's numbers. Ask me how to do something, what a number means, or just chat.",
        ar: "أنا مساعد زيموس 🤖💚 عارف كل صفحة في لوحة التحكم، وبقرا أرقام متجرك. اسألني أعمل حاجة إزاي، أو رقم معناه إيه، أو ندردش عادي.",
      },
    ],
  },
  {
    id: "robot",
    said: "انت بوت|انت روبوت|انت انسان|انت بني ادم|انت حقيقي|انت ذكاء اصطناعي|بوت ولا انسان|انت بشر|are you a bot|are you a robot|are you human|are you real|are you ai|are you a person",
    answers: [
      { en: "A robot, yes 🤖 but one who knows your store. If you'd rather talk to a person, write \"support\" and I'll take you to the team.", ar: "روبوت آه 🤖 بس عارف متجرك كويس. ولو حابب تكلم حد من الفريق، اكتب «الدعم» وأوصلك بيهم." },
    ],
  },
  {
    id: "age",
    said: "عندك كام سنه|انت عندك كام سنه|عمرك كام|سنك كام|اتولدت امتي|how old are you|your age",
    answers: [{ en: "Robots don't count birthdays 🎂😄 I count orders.", ar: "الروبوتات ما بتعدّش أعياد ميلاد 🎂😄 أنا بعدّ أوردرات." }],
  },
  {
    id: "where-from",
    said: "انت منين|انت فين|ساكن فين|عايش فين|بلدك ايه|where are you from|where are you|where do you live",
    answers: [{ en: "I live here, in the corner of your dashboard 🏠 Open me from any page.", ar: "أنا ساكن هنا في ركن لوحة التحكم 🏠 هتلاقيني في أي صفحة." }],
  },
  {
    id: "doing",
    alone: true,
    said: "بتعمل ايه|بتعمل اي|بتعمل ايه دلوقتي|انت بتعمل ايه|ايه اللي بتعمله|what are you doing|what do you do",
    answers: [{ en: "Waiting for your question ☕ Here is what I'm good at 👇", ar: "مستني سؤالك ☕ ودي حاجات بعرف أعملها 👇" }],
  },
  {
    id: "can-do",
    said:
      "تقدر تعمل ايه|بتعرف تعمل ايه|تعرف تعمل ايه|ممكن تساعدني في ايه|تساعدني في ايه|بتساعد في ايه|تقدر تساعدني في ايه|ساعدني|ساعديني|محتاج مساعده|عايز مساعده|مساعده|ممكن مساعده|ممكن سؤال|عندي سؤال|عايز اسال|عايز اسالك سؤال|ممكن اسال|" +
      "what can you do|what can you help me with|how can you help|help|help me|can you help me|i need help|i have a question|can i ask|can i ask you something",
    answers: [
      {
        en: "Lots of things 🙌\n- Your store's numbers: sales, orders, visits, best sellers 📊\n- An order by its number: write \"order 1024\" 📦\n- How to do anything in the dashboard, with a picture 🖼️\n- Take you to any page or setting 📍\n- Ideas for selling more 💡",
        ar: "حاجات كتير 🙌\n- أرقام متجرك: المبيعات والطلبات والزيارات والأكتر مبيعًا 📊\n- أي طلب برقمه: اكتب «طلب 1024» 📦\n- إزاي تعمل أي حاجة في لوحة التحكم، بالصورة 🖼️\n- أوصّلك لأي صفحة أو إعداد 📍\n- أفكار تزوّد بيها البيع 💡",
      },
    ],
  },
  {
    id: "good-night",
    said: "تصبح علي خير|تصبحي علي خير|تصبحوا علي خير|تصبح ع خير|هنام|انا هنام|رايح انام|good night|goodnight|gn|sweet dreams",
    answers: [{ en: "Good night{name} 🌙 Your store stays open while you sleep 😴", ar: "وانت من أهل الخير{name} 🌙 متجرك شغال وانت نايم 😴" }],
  },
  {
    id: "bye",
    said: "باي|باي باي|مع السلامه|سلامتك|اشوفك بعدين|اشوفك|الي اللقاء|انا ماشي|يلا باي|يلا سلام|سلام بقي|bye|bye bye|goodbye|good bye|see you|see you later|see ya|take care",
    answers: [
      { en: "Bye{name}! 👋 Good luck with your sales. I'm here whenever you need me.", ar: "مع السلامة{name} 👋 بالتوفيق في البيع، وأنا هنا وقت ما تحتاجني." },
      { en: "Take care{name} 💚 See you soon!", ar: "في رعاية الله{name} 💚 مستنيك!" },
    ],
  },
  {
    id: "friday",
    said: "جمعه مباركه|جمعه مباركه عليك|جمعه طيبه|jumma mubarak|gom3a mobaraka",
    brief: { en: "A blessed Friday to you 🤍", ar: "جمعة مباركة 🤍" },
    answers: [{ en: "A blessed Friday to you and yours 🤍🤲", ar: "جمعة مباركة عليك وعلى أهلك 🤍🤲" }],
  },
  {
    id: "holiday",
    said:
      "رمضان كريم|رمضان مبارك|عيد مبارك|عيد سعيد|عيدكم مبارك|كل سنه وانت طيب|كل سنه وانتي طيبه|كل سنه وانتم طيبين|كل عام وانتم بخير|كل عام وانت بخير|ramadan kareem|ramadan mubarak|eid mubarak|happy eid|happy new year|merry christmas|happy holidays",
    brief: { en: "The same to you! 🎉", ar: "وانت طيب وبخير 🎉" },
    answers: [
      { en: "The same to you and your family! 🎉✨ The seasons sell: is your offer ready?", ar: "وانت طيب وبألف خير 🎉✨ المواسم رزق: عرض الموسم جاهز في متجرك؟" },
    ],
  },
  {
    id: "congrats",
    alone: true,
    said: "مبروك|الف مبروك|مبارك|congratulations|congrats",
    answers: [{ en: "Congratulations to us both 🥳", ar: "الله يبارك فيك 🥳 مبروك علينا كلنا!" }],
  },
  {
    id: "faith",
    alone: true,
    said: "ان شاء الله|انشاء الله|يا رب|يارب|ما شاء الله|ماشاء الله|سبحان الله|توكلنا علي الله|صلي علي النبي|لا حول ولا قوه الا بالله|بسم الله|inshallah|in sha allah|mashallah|masha allah",
    answers: [{ en: "Inshallah, all good things 🤲", ar: "إن شاء الله كل خير 🤲" }],
  },
  {
    id: "wait",
    alone: true,
    said: "ثانيه|ثانيه واحده|لحظه|دقيقه|استني|استني شويه|wait|one second|one moment|hold on|just a minute|brb",
    answers: [{ en: "Take your time ⏳ I'm not going anywhere.", ar: "براحتك ⏳ أنا مش رايح في حتة." }],
  },
  {
    id: "test",
    alone: true,
    said: "تجربه|تيست|اختبار|بجرب|بجربك|انت شغال|شغال|فينك|حد هنا|في حد هنا|موجود|انت موجود|انت هنا|معايا|انت معايا|test|testing|are you there|anyone here|anybody here|you there",
    answers: [{ en: "I'm here and working ✅ Ask away!", ar: "موجود وشغال ✅ اسأل براحتك!" }],
  },
  {
    id: "weather",
    said: "الجو عامل ايه|الجو ايه|الجو عامل ايه النهارده|الطقس|الطقس ايه|درجه الحراره كام|weather|how is the weather|what is the weather",
    answers: [{ en: "I can't see the weather from here 🌦️ but I can tell you how the sales are today!", ar: "الجو برّه مش باين لي من هنا 🌦️ بس أقدر أقولك جو المبيعات النهارده!" }],
  },
  {
    id: "food",
    said: "اكل ايه|اكل ايه النهارده|انا جعان|جعان|جعانه|كلت ايه|اتغديت|فطرت|بتاكل ايه|i am hungry|i m hungry|hungry|what should i eat",
    answers: [{ en: "I run on electricity ⚡ but for you: a good meal first, then the orders 🍽️😄", ar: "أنا ماشي بالكهربا ⚡ بس نصيحتي: كُل لقمة حلوة الأول، والأوردرات بعدها 🍽️😄" }],
  },
  {
    id: "love-who",
    said: "بتحب مين|انت بتحب مين|بتحبني|انت بتحبني|do you love me|who do you love",
    answers: [{ en: "I love merchants who answer their orders fast 💚😄", ar: "بحب التاجر اللي بيرد على أوردراته بسرعة 💚😄" }],
  },
  {
    id: "sleep",
    said: "انت بتنام|بتنام امتي|مش بتنام|انت مبتنامش|do you sleep|when do you sleep",
    answers: [{ en: "Never 😴❌ Two in the morning or six, I'm here.", ar: "ولا بغمض 😴❌ الساعة 2 بالليل أو 6 الصبح، أنا هنا." }],
  },
  {
    id: "made-by",
    said: "مين عملك|مين اللي عملك|مين صنعك|مين برمجك|who made you|who created you|who built you",
    answers: [{ en: "The Zimos team built me 🛠️💚", ar: "فريق زيموس هو اللي عملني 🛠️💚" }],
  },
  {
    id: "speaks",
    said: "انت بتفهم عربي|بتتكلم عربي|انت بتتكلم عربي|بتتكلم انجليزي|بتفهم مصري|بتفهم فرانكو|do you speak arabic|do you speak english|do you understand arabic",
    answers: [{ en: "Arabic, English, and Arabic in Latin letters too 😎 Write as you like.", ar: "عربي ومصري وإنجليزي وفرانكو كمان 😎 اكتب زي ما تحب." }],
  },
  {
    id: "time",
    said: "الساعه كام|الساعه كام دلوقتي|الوقت كام|النهارده ايه|النهارده كام|تاريخ النهارده|تاريخ النهارده ايه|what time is it|what s the time|what is the date|what day is it|what is today",
    answers: [{ en: "It is {now} ⏰", ar: "دلوقتي {now} ⏰" }],
  },
  {
    id: "what-now",
    alone: true,
    said: "اعمل ايه دلوقتي|هعمل ايه دلوقتي|اعمل ايه|مش عارف اعمل ايه|what should i do now|what now|what should i do",
    answers: [{ en: "Let's look at what is waiting first: orders to confirm, then today's sales 👇", ar: "نبص الأول على اللي مستنيك: الطلبات اللي عايزة تأكيد، وبعدها مبيعات النهارده 👇" }],
  },
  {
    id: "bored",
    alone: true,
    said: "ندردش|عايز ادردش|نتكلم شويه|كلمني|اتكلم معايا|احكيلي حاجه|احكيلي|let s chat|talk to me|chat with me",
    answers: [{ en: "I'd love to 😄 Tell me: what do you sell, and which product do you love most?", ar: "يلا بينا 😄 احكيلي: بتبيع إيه، وأنهي منتج أقرب لقلبك؟" }],
  },
];

/** What an emoji on its own says. */
const EMOJI: readonly [RegExp, string][] = [
  [/[😂🤣😄😆😁😹😅]/u, "laugh"],
  [/[❤🧡💛💚💙💜🤍🖤🥰😍😘🌹💐👏🔥💯🤩]/u, "praise"],
  [/[👍👌✅🤝🫡]/u, "ok"],
  [/[🙏]/u, "thanks"],
  [/[👋🤚🖐✋]/u, "hello"],
  [/[😢😭😞😔😩😫😣🥺💔☹]/u, "tired"],
  [/[😡🤬👎]/u, "insult"],
  [/[🎉🥳🎊]/u, "congrats"],
  [/[😴💤]/u, "good-night"],
];

/** How people are called while they are spoken to: nothing of the question. */
const CALLED = new Set(
  foldText("يا كبير يكبير باشا يباشا ياباشا ريس يريس معلم يمعلم برنس يبرنس صاحبي يصاحبي حبيبي يحبيبي حبي غالي يغالي يسطا يسطي اسطي عم يعم بيه فندم استاذ هندسه بشمهندس دكتور زيموس يزيموس زيمو بقي بقا كده والله bro man dude buddy sir zimos dear friend").split(" ")
);

const HEARD = TALK.filter((talk) => talk.id !== "game" || HELP_GAME_ENABLED);

const PHRASES = HEARD.flatMap((talk) => talk.said.split("|").map((phrase) => ({ talk, words: foldText(phrase).split(" ") }))).sort((a, b) => b.words.length - a.words.length);

/** "شكراااا" is شكرا and "هههههه" is ه: a letter held down is one letter. */
const unstretch = (text: string) => text.replace(/([^\d])\1{2,}/gu, "$1");

const same = (said: string, typed: string) => said === typed || (said.length >= 5 && typed.length >= 5 && oneSlip(said, typed));

interface Heard {
  talks: Talk[];
  rest: string[];
}

/** Takes the greetings, thanks and names off both ends of the words. */
function peel(words: string[], whole: boolean): Heard {
  const phrases = whole ? PHRASES : PHRASES.filter((phrase) => !phrase.talk.alone);
  const talks: Talk[] = [];
  let rest = words;
  for (;;) {
    if (rest.length === 0) break;
    if (CALLED.has(rest[0])) rest = rest.slice(1);
    else if (CALLED.has(rest[rest.length - 1])) rest = rest.slice(0, -1);
    else {
      const first = phrases.find(({ words: said }) => said.length <= rest.length && said.every((word, i) => same(word, rest[i])));
      const last = first ? undefined : phrases.find(({ words: said }) => said.length <= rest.length && said.every((word, i) => same(word, rest[rest.length - said.length + i])));
      if (first) {
        talks.push(first.talk);
        rest = rest.slice(first.words.length);
      } else if (last) {
        talks.push(last.talk);
        rest = rest.slice(0, rest.length - last.words.length);
      } else break;
    }
  }
  return { talks, rest };
}

export interface SmallTalk {
  /** What was said, the last word of it first to answer: "مساء الخير، ازيك" is answered as ازيك after مساء الخير. */
  ids: string[];
  /** The answer, when the message was conversation alone; else the few words said before the question's answer. */
  text: string | null;
  /** What is left to answer; "" when nothing is. */
  question: string;
}

/** The language a message is answered in: an Arabic one in Arabic, whatever the dashboard is shown in. */
export const spokenLocale = (typed: string, locale: Locale): Locale => (/[\u0621-\u064A]/.test(typed) ? "ar" : locale);

/**
 * What a message says besides its question. `turn` picks among the answers,
 * and `name` is the member's first name, or "".
 */
export function hearSmallTalk(typed: string, locale: Locale, name: string, turn: number): SmallTalk {
  const said = spokenLocale(typed, locale);
  const words = foldText(unstretch(typed)).split(" ").filter(Boolean);
  const calling = name ? (said === "ar" ? ` يا ${name}` : `, ${name}`) : "";
  const say = (text: Text) => textIn(text, said).replace("{name}", calling).replace("{now}", dateFormat({ weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }, said === "ar" ? ARABIC_INTL : "en-EG").format(new Date()));
  const pick = (talk: Talk) => say(talk.answers[turn % talk.answers.length]);

  if (words.length === 0) {
    const id = EMOJI.find(([face]) => face.test(typed))?.[1];
    const talk = TALK.find((entry) => entry.id === id);
    return talk ? { ids: [talk.id], text: pick(talk), question: "" } : { ids: [], text: null, question: typed.trim() };
  }

  const all = peel(words, true);
  if (all.rest.length === 0 && all.talks.length > 0) {
    // "Good evening, how are you, thanks": each short, and the last one whole.
    const talks = [...new Set(all.talks)];
    const main = talks.reduce((best, talk) => (best.brief && !talk.brief ? talk : talk.id === "how-are-you" ? talk : best), talks[0]);
    const before = talks.filter((talk) => talk !== main && talk.brief).map((talk) => say(talk.brief!));
    return { ids: talks.map((talk) => talk.id), text: [...before, pick(main)].join("\n"), question: "" };
  }

  const { talks, rest } = peel(words, false);
  // Only a name was called, or nothing was said at all: the message is the question.
  if (rest.length === 0) return { ids: ["hello"], text: say(TALK.find((talk) => talk.id === "hello")!.answers[0]), question: "" };
  const briefs = [...new Set(talks)].filter((talk) => talk.brief).map((talk) => say(talk.brief!));
  return { ids: talks.map((talk) => talk.id), text: briefs.length > 0 ? briefs.join(" ") : null, question: talks.length > 0 ? rest.join(" ") : typed.trim() };
}

export const ALL_SMALL_TALK = HEARD;
