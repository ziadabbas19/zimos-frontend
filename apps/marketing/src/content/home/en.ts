import type { HomeCopy } from "./types";

/** The home page in English, the version written first (see types.ts for what may be said). */
export const en: HomeCopy = {
  meta: {
    title: "Zimos — Online Store Builder to Run and Grow Your Store",
    description:
      "Zimos lets you build a complete online store in 5 minutes. Start from a ready template, confirm orders before they ship, and see what you keep after costs.",
  },

  hero: {
    title: ["Build your store.", "Connect your tools."],
    body: "Choose a template, add products and make it yours **without code**. Connect your ads, then set up payments and shipping.",
    primaryCta: "Create your store",
    secondaryCta: "Browse templates",
    terms: {
      free: "Build and preview your store **without a card**. You pay when you publish it.",
      from: "from",
      month: "a month",
      or: "or",
      order: "an order",
    },
    flow: { from: "Customers from everywhere, one store", to: "Orders, and the profit on each one" },
    stagesLabel: "Store shown",
    stages: { "05": "Menswear", "19": "Café", "26": "Kitchen", "25": "Fashion", "12": "Electronics", "02": "Furniture", "17": "Juices", "22": "Services" },
    deskAlt: "{store}: the store's home page on a computer",
    phoneAlt: "{store}: the same store on a phone",
  },

  tour: {
    heading: "Run it all from one dashboard",
    lead: "**Khatab Group's own store on ZIMOS**, with its real figures. Its customers' names and phones are hidden.",
    tabsLabel: "Screens of the platform",
    hint: "Choose a point to see it on the screen.",
    whole: "Show the whole screen",
    screens: {
      orders: {
        tab: "Orders",
        title: "See which orders need attention",
        body: "Update statuses, book shipments or print labels for multiple orders at once.",
        alt: "The orders page: the stages with their counts, a search field, and a list of orders with customer, place, products, delivery chance, amount and stage.",
        points: [
          { title: "Orders by stage", body: "See how many orders are waiting, and at which stage." },
          { title: "Find any order", body: "Search by order number, name, phone or waybill, or open the filters." },
          { title: "Order summary", body: "Customer, place, products, amount and the chance it will be received." },
        ],
      },
      home: {
        tab: "Home",
        title: "Your store at a glance",
        body: "Compare sales, average order value and conversion with the previous period.",
        alt: "The dashboard's home page: the period, four figures compared with the period before, and total sales day by day.",
        points: [
          { title: "Choose a date range", body: "Today, this month, last month or dates you pick." },
          { title: "Key metrics", body: "Total and net sales, average order value and conversion rate, each with its change from the period before." },
          { title: "Sales day by day", body: "The dashed line is the period before." },
        ],
      },
      editor: {
        tab: "Store editor",
        title: "Make the storefront yours",
        body: "Edit text and images on the page and preview changes before publishing.",
        alt: "The store editor: the store's page in the middle, and beside it the list of its sections.",
        points: [
          { title: "The page as customers see it", body: "Edit the text or change a picture right where it is." },
          { title: "Sections", body: "Add one, move it or hide it. There are more than 100 to choose from." },
          { title: "Saved as you work", body: "Every change is saved, and customers see it only after you publish." },
        ],
      },
      store: {
        tab: "Your store",
        title: "Your store, as customers see it",
        body: "They browse and order from their phone, and pay on delivery.",
        alt: "Khatab Group's home page: its logo and menu, and a kitchen sink with running water beside the way to its products.",
        points: [
          { title: "Your name and menu", body: "Your logo, pages, search and cart, in the colors you choose." },
          { title: "The product up front", body: "A picture of your products is the first thing they see." },
          { title: "A clear way to buy", body: "One button takes them to your products." },
        ],
      },
      analytics: {
        tab: "Analytics",
        title: "See how your orders turned out",
        body: "Sales, confirmation, delivery and returns, on one page.",
        alt: "The analytics page: eight figures with their change from the period before, then total sales and what they are made of.",
        points: [
          { title: "This period and the one before", body: "Every figure is compared with the period before." },
          { title: "From the order to the delivery", body: "What was confirmed, shipped, delivered and returned." },
          { title: "Separate reports", body: "Orders, products, visits and where the sales came from." },
        ],
      },
    },
    link: "See every feature",
  },

  templates: {
    heading: "Find a design that fits your products",
    lead: "Preview a template on a phone and a computer, then add **your logo, colors and pictures**.",
    kindsLabel: "Kind of store",
    kinds: {
      all: "All",
      fashion: "Fashion",
      home: "Home and furniture",
      food: "Food and restaurants",
      electronics: "Electronics",
      kids: "Mother and baby",
      other: "Other",
    },
    names: {
      "23": "Clothing store",
      "24": "Baby essentials",
      "25": "Fashion and clothing",
      "26": "Kitchen and bath",
      "13": "Smart watches",
      "02": "Furniture and decor",
      "18": "Fast food",
      "05": "Men's fashion",
      "04": "Fashion and beauty",
      "15": "Electronics and computers",
      "09": "Pillows and bedding",
      "20": "Grill house",
      "01": "Women's fashion",
      "12": "Watches and smart devices",
      "17": "Fruit and juices",
      "10": "Winter wear",
      "03": "Modern fashion",
      "19": "Café and restaurant",
      "08": "Sports shoes",
      "14": "Youth clothing",
      "21": "Fine dining",
      "06": "Dresses and style",
      "16": "Clothing and accessories",
      "22": "Services and business",
    },
    liveBadge: "Live on ZIMOS",
    visit: "Visit the store",
    ownBadge: "Designed by ZIMOS",
    templateLabel: "Template {n}",
    view: "Preview",
    showAll: "Show all {n} designs",
    viewerLabel: "Design preview",
    onComputer: "Computer",
    onPhone: "Phone",
    previous: "Previous design",
    next: "Next design",
    close: "Close the preview",
    scrollHint: "Scroll inside the screen to see the whole page.",
    cta: "Create your store",
    note: "Every template comes in Arabic and English, for computers and phones. You choose yours after you sign up. The products in the pictures are samples.",
  },

  lab: {
    heading: "Try your store's design",
    lead: "Type your store's name and pick a button color, **and see the change at once**.",
    nameLabel: "Store name",
    namePlaceholder: "Nova",
    colourLabel: "Button color",
    colours: { berry: "Berry", blue: "Blue", green: "Green", navy: "Navy" },
    flip: "Swap sides",
    badge: "New arrival",
    product: "iPhone 17 Pro",
    productAlt: "An orange iPhone 17 Pro, front and back",
    buy: "Buy now",
    note: "A preview only. Press “Buy now” to try the checkout.",
  },

  payments: {
    heading: "How will customers pay?",
    lead: "Choose a payment method to try **the last step of an order**.",
    listLabel: "Payment methods",
    methods: {
      cash: {
        title: "Cash on delivery",
        tag: "Built in",
        body: "The customer pays when the parcel arrives. You can confirm the order before it goes to the shipping company.",
        due: "Due on delivery",
      },
      card: {
        title: "Bank card",
        tag: "Through a gateway",
        body: "Connect your store's account with a supported payment gateway to accept cards. The money goes straight to that account.",
        due: "Due through the gateway",
      },
      instapay: {
        title: "InstaPay",
        tag: "Checked by hand",
        body: "The customer transfers the amount with InstaPay, and your team checks that it arrived before shipping.",
        due: "Amount to transfer",
      },
      wallet: {
        title: "Mobile wallet",
        tag: "Checked by hand",
        body: "The customer transfers the amount to your wallet, and your team checks it before preparing the order.",
        due: "Amount to transfer",
      },
    },
    summary: "Order summary",
    note: "A sample order with no shipping fee. Nothing is charged.",
  },

  start: {
    heading: "Launch your store in five steps",
    free: "Free setup. No card required.",
    paid: "Pay when you publish",
    steps: [
      { title: "Create your account", body: "With Google or your email." },
      { title: "Choose a template", body: "Preview it before you choose." },
      { title: "Add your products", body: "One by one, or from an Excel file." },
      { title: "Set up delivery and payment", body: "Set a shipping price for each governorate." },
      { title: "Choose a plan and publish", body: "We check your transfer, usually within a working day." },
    ],
    cta: "Create your store",
  },

  growth: {
    heading: "Increase your average order value",
    lead: "Offer a matching product **before, during and after the order**.",
    adds: "on the order",
    rowLabel: "Three offers on the customer's phone",
    screens: {
      offer: {
        title: "A lower price for more than one",
        body: "The customer **sees the saving before choosing**.",
        alt: "Three choices: one case for EGP 450, two for 810 and three for 1,080, each with its saving.",
      },
      form: {
        title: "An add-on in the order form",
        body: "The customer adds a case **in one tap**.",
        alt: "The order form: an iPhone 17 Pro for EGP 79,900, a case added for 350 instead of 450, and a total of EGP 80,250.",
      },
      after: {
        title: "One more offer after the order",
        body: "They add a charger **without filling in the form again**.",
        alt: "The page after ordering: a fast charger for EGP 950 instead of 1,100, with one button to add it to the order.",
      },
    },
    drawn: { phone: "iPhone 17 Pro", case: "iPhone case", charger: "Fast charger", counts: ["One case", "Two cases", "Three cases"], save: "Save", total: "Total", ordered: "We have your order", add: "Add to my order" },
    lost: {
      title: "Recover abandoned carts",
      body: "If a customer typed a phone number and didn't finish, you find the order in your dashboard. **Call them** and complete it together.",
      plan: "abandoned_cart",
    },
    link: "All the marketing tools",
  },

  risk: {
    heading: "Which orders need a second look?",
    lead: "Use delivery estimates to prioritize confirmation calls before shipping. Estimates are not guarantees.",
    points: [
      {
        title: "Delivery history for the phone number",
        body: "How they ended in every store on ZIMOS, as counts only. No store sees another store's orders.",
      },
      { title: "New phone numbers", body: "The share of orders delivered in the same governorate." },
      { title: "Prioritize follow-up calls", body: "Call these customers first, then decide." },
    ],
    alt: "The orders list with a delivery chance on each order, and the orders under 40% in red.",
    caption: "Three orders to Youssef's number came back before this one, so his row is red.",
    link: "Protection from fake orders",
  },

  journey: {
    heading: "From ad click to payout",
    lead: "Follow one order, **and see what you keep from it**.",
    who: { customer: "Customer", team: "Your team", courier: "Shipping company", zimos: "ZIMOS" },
    steps: {
      ad: {
        time: "Day 1",
        status: "Visit",
        title: "The ad",
        body: "Sara taps the iPhone ad, and **ZIMOS keeps the campaign's name**.",
        money: "Ad cost for this order: {ads}",
        alt: "An iPhone ad on Instagram, from the iPhone offers campaign.",
      },
      order: {
        time: "Day 1, 9:14 pm",
        status: "New",
        title: "The order",
        body: "She chooses cash on delivery, and **ZIMOS reserves the phone**.",
        money: "{price} ordered, not paid yet",
        alt: "An order for an iPhone 17 Pro at EGP 79,900, cash on delivery, with the order button.",
      },
      confirm: {
        time: "Day 2, 10:32 am",
        status: "Confirmed",
        title: "The call",
        body: "Your team calls her and records the answer. **Nothing ships before she confirms**.",
        money: "{price} confirmed",
        alt: "Sara Mahmoud's order of EGP 79,900, a button to call her, and the order confirmed.",
      },
      ship: {
        time: "Day 2, 5:20 pm",
        status: "With the courier",
        title: "The parcel",
        body: "Your team prints the waybill and **hands the parcel over**.",
        money: "Product {goods}, packaging {packaging}",
        alt: "A parcel with its waybill printed, now with the courier.",
      },
      deliver: {
        time: "Day 4",
        status: "Delivered",
        title: "The delivery",
        body: "Sara follows it on your store, then **pays the courier**.",
        money: "The shipping company keeps {shipping} for delivery and {collection} for collecting the cash",
        alt: "The order's progress: ordered, confirmed, shipped, delivered.",
      },
      transfer: {
        time: "Day 8",
        status: "Paid to you",
        title: "The transfer",
        body: "You upload the shipping company's statement, and **ZIMOS shows how much you received**.",
        money: "{received} paid to you",
        alt: "The courier's statement: EGP 79,900 collected, 949 in fees, and EGP 78,951 paid to you.",
      },
      profit: {
        time: "On your Real profit page",
        status: "Profit calculated",
        title: "The profit",
        body: "What you received, **less the product, packaging and ad**.",
        money: "{profit} left from this order",
      },
    },
    leftLabel: "Left from this order so far",
    cardLabel: "The order as it moves",
    product: "iPhone 17 Pro",
    sumLabel: "The order's figures",
    sum: {
      value: "Order value",
      ads: "Ad",
      goods: "Product and packaging",
      delivery: "Shipping and collection",
      profit: "Profit",
    },
    drawn: { ad: "Instagram ad", campaign: "iPhone offers", cash: "Cash on delivery", buy: "Order now", customer: "Sara Mahmoud", call: "Call the customer", confirmed: "Order confirmed", waybill: "Waybill printed", shipped: "With the courier", track: ["Ordered", "Confirmed", "Shipped", "Delivered"], collected: "Collected", fees: "Courier fees", received: "Paid to you" },
    back: {
      title: "What if the customer refuses the parcel?",
      body: "The phone returns to your stock, and you lose the cost of shipping ({shipping}), the return ({returnShipping}) and the ad ({ads}).",
      result: "{loss} lost",
    },
    note: "A sample order. In your store the costs are the ones you enter.",
  },

  profit: {
    heading: "{sales} ordered. {profit} after direct costs.",
    lead: "A 30-day example using delivered revenue only. Figures exclude payroll, rent, taxes and ZIMOS fees.",
    listLabel: "From total sales to profit",
    lines: {
      total: "Total sales",
      cancelled: "Cancelled",
      returned: "Returned",
      net: "Net sales",
      open: "Still on the way",
      delivered: "Revenue of delivered orders",
      goods: "Products and packaging",
      shipping: "Shipping, out and back",
      collection: "Collection fees",
      ads: "Ads",
      profit: "Profit after these costs",
    },
    notes: {
      total: "Everything ordered, before cancellations and returns.",
      delivered: "What customers received and paid for.",
      shipping: "The shipping company keeps this and the collection fees, and transfers you the rest.",
      profit: "Before salaries, rent, taxes and your ZIMOS plan.",
    },
    link: "See the reports",
  },

  pricing: {
    heading: "What does it cost to publish your store?",
    lead: "**Build your store for free**. When you publish, choose how to pay for each store.",
    talk: { question: "Already selling thousands of orders a month?", link: "Contact us" },
  },

  features: {
    heading: "Tools for every stage of a sale",
    cash: "On delivery",
    stages: ["New", "Confirmed", "On its way", "Delivered"],
    groups: [
      {
        id: "build",
        title: "Build",
        gain: "Create your store without code.",
        alt: "A bathroom and kitchen store open on a computer, and a clothing store on a phone beside it.",
        section: "store",
      },
      {
        id: "sell",
        title: "Sell",
        gain: "Customers pay the way that suits them.",
        alt: "An iPhone with the ways to pay around it: cash on delivery, InstaPay and three wallets.",
        section: "products",
      },
      {
        id: "manage",
        title: "Manage",
        gain: "Know each order's next step.",
        alt: "An order passing its four stages: new, confirmed, on its way, then delivered.",
        section: "orders",
      },
      {
        id: "grow",
        title: "Grow",
        gain: "Bring ad visitors back to your store.",
        alt: "The ad platforms around your store: Meta, TikTok, Snapchat and Google.",
        section: "marketing",
      },
      {
        id: "analyze",
        title: "Analyze",
        gain: "Base your decisions on delivered orders.",
        alt: "Bars of sales rising week after week.",
        section: "reports",
      },
    ],
    link: "All features",
  },

  integrations: {
    heading: "What would you like to connect?",
    lead: "Choose a tool to see **how it works with your store**.",
    toolsLabel: "Choose a tool",
    exampleLabel: "Example",
    all: "Everything you can connect: payments, shipping, messages and more",
    tools: [
      {
        name: "Meta",
        mark: "meta.svg",
        title: "Show your products in your ads",
        body: "Connect tracking directly, and add **your product link** in your ad account.",
        example: ["You add a product", "The product link refreshes", "It shows in the catalog"],
      },
      {
        name: "TikTok",
        mark: "tiktok.svg",
        title: "See what happens after the ad",
        body: "Connect tracking directly to see **what the visitor did** next.",
        example: ["Viewed the product", "Added it to the cart", "Placed the order"],
      },
      {
        name: "Snapchat",
        mark: "snapchat.svg",
        title: "Measure what your ad sold",
        body: "Connect tracking directly, so **a purchase in your store** reaches your ad account.",
        example: ["Tapped the ad", "Bought from your store", "The purchase reached Snapchat"],
      },
      {
        name: "Google Analytics",
        mark: "google.png",
        title: "Know where visitors come from",
        body: "Connect Google Analytics 4 directly and compare **your traffic sources**.",
        example: ["Came from Google Search", "Opened the summer collection", "Went to a product page"],
      },
      {
        name: "Clarity",
        mark: "clarity.svg",
        title: "See where shoppers stop",
        body: "Connect Microsoft Clarity directly and check **your click and scroll maps**.",
        example: ["Opened the product page", "Scrolled to the description", "Stopped before the buy button"],
      },
      {
        name: "Google Sheets",
        mark: "google-sheets.svg",
        title: "Share orders with your team",
        body: "Send each order to your sheet through **a link you create** in your automation tool.",
        example: ["New order 1042", "Reaches your link", "Shows in the team's sheet"],
      },
    ],
    ways: { builtin: "Built in", direct: "Direct", link: "By link", manual: "By hand" },
    groups: [
      {
        title: "Ads",
        rows: [
          {
            way: "direct",
            items: [
              { name: "Meta", mark: "meta.svg" },
              { name: "TikTok", mark: "tiktok.svg" },
              { name: "Snapchat", mark: "snapchat.svg" },
              { name: "Google", mark: "google.png" },
            ],
          },
          { way: "link", items: [{ name: "Your product catalog on all four" }] },
        ],
      },
      {
        title: "Analytics",
        rows: [
          {
            way: "direct",
            items: [
              { name: "Google Analytics 4", mark: "google.png" },
              { name: "Google Tag Manager", mark: "google-tag-manager.svg" },
              { name: "Microsoft Clarity", mark: "clarity.svg" },
            ],
          },
        ],
      },
      {
        title: "Payments",
        rows: [
          { way: "builtin", items: [{ name: "Cash on delivery" }] },
          { way: "direct", items: [{ name: "Cards, through your own payment gateway account" }] },
          { way: "manual", items: [{ name: "InstaPay", mark: "instapay.png" }, { name: "Mobile wallets" }] },
        ],
      },
      {
        title: "Shipping",
        rows: [
          { way: "direct", items: [{ name: "With one shipping company: booking, waybill and status" }] },
          { way: "manual", items: [{ name: "With any other company: by tracking number" }] },
        ],
      },
      {
        title: "Messages",
        rows: [
          { way: "builtin", items: [{ name: "Email campaigns to your customers" }], plan: "email_campaigns" },
        ],
      },
      {
        title: "Automation and developers",
        rows: [
          { way: "builtin", items: [{ name: "REST API and webhooks", href: "https://api.zimos.co/public-docs/" }], plan: "api_access" },
          {
            way: "direct",
            items: [
              { name: "Claude", mark: "claude.svg" },
              { name: "ChatGPT", mark: "chatgpt.svg" },
            ],
          },
          {
            way: "link",
            items: [
              { name: "Google Sheets", mark: "google-sheets.svg" },
              { name: "Zapier", mark: "zapier.svg" },
              { name: "Make", mark: "make.svg" },
              { name: "n8n", mark: "n8n.svg" },
            ],
          },
        ],
      },
    ],
  },

  assistant: {
    heading: "Run your store from Claude or ChatGPT",
    lead: "Write what you need in the chat, **and it's done in your store**.",
    plan: "api_access",
    tasksLabel: "What you can ask for",
    exampleLabel: "Example",
    tasks: {
      add: {
        title: "Add a product",
        body: "With its price, sizes, colors and pictures.",
        ask: "Add an iPhone case for EGP 450, in blue, black and orange.",
        reply: "Added as a draft. Shall I put it on sale?",
      },
      price: {
        title: "Change a price",
        body: "Or the stock, or the description.",
        ask: "Make the fast charger EGP 950 instead of 1,100.",
        reply: "Done. The new price is in your store now.",
      },
      page: {
        title: "Edit a page",
        body: "Its sections, text, colors and logo.",
        ask: "Add a questions section to the home page, after the products.",
        reply: "Added as a draft. Customers see it after you publish.",
      },
      sales: {
        title: "Ask about your numbers",
        body: "Sales, profit, delivery and best sellers.",
        ask: "How much did I sell in the last 30 days, and what did I make?",
        reply: "Here are your last 30 days:",
      },
    },
    drawn: { case: "iPhone case", colours: "Blue, black, orange", charger: "Fast charger", draft: "Draft", home: "Home page", sections: ["Banner", "Products", "Questions"], orders: "Orders", total: "Total sales", profit: "Net profit" },
    connect: {
      heading: "Connected in three steps",
      steps: [
        { title: "Copy the connection link", body: "From your store's dashboard." },
        { title: "Add it to Claude or ChatGPT", body: "On the page where it connects to other services." },
        { title: "Choose what it may do", body: "Publishing stays off until you allow it." },
      ],
    },
    facts: [
      "Page edits stay drafts until they are published.",
      "It doesn't see your customers' names, phones or addresses.",
      "Disconnect it from your dashboard at any time.",
    ],
    note: "You need your own Claude or ChatGPT account. ChatGPT offers this on its Business, Enterprise and Edu plans.",
  },

  safety: {
    heading: "Control your data and team access",
    facts: [
      { id: "private", title: "Your data is yours alone", body: "No other store can open it, and **we don't sell it**." },
      { id: "export", title: "Take it with you", body: "Orders in an Excel file and customers in a CSV file, **whenever you want**." },
      { id: "account", title: "Your account is protected", body: "**Two-step sign-in**, and one button to sign out everywhere." },
      {
        id: "team",
        title: "A role for each person",
        body: "**Six ready roles**, and a log of every change.",
        plan: "staff_accounts",
        link: { label: "What each role can open", href: "/features#team" },
      },
    ],
  },

  // None yet. A story goes in when its merchant agrees to be named, in their own words.
  stories: {
    heading: "From merchants on ZIMOS",
    items: [],
  },

  faq: {
    heading: "Frequently asked questions",
    contactLink: "Another question? Message us",
    orderFee: "With pay per order, when is the fee taken?",
    items: [
      {
        question: "Do I need technical experience?",
        answer:
          "No. You start from a ready template, click any part of the page to change it, and add products by filling in a form or uploading a file.",
      },
      {
        question: "What can I do before I pay?",
        answer:
          "Create your account, choose a template, add your products and preview the whole store. You pay when you want to publish it and take orders.",
      },
      {
        question: "How do I pay, and does it renew automatically?",
        answer:
          "By InstaPay or a mobile wallet. You send a picture of the transfer and we check it, usually within a working day. Nothing renews or is charged automatically.",
      },
      {
        question: "How do my customers pay?",
        answer:
          "Cash on delivery, or a transfer by InstaPay or a mobile wallet that your team checks before shipping. For cards, you connect your own payment gateway account and the money goes straight to it.",
      },
      {
        question: "Does it work with my shipping company?",
        answer:
          "Yes. One company is connected directly, so ZIMOS books the shipment and updates its status. With any other you add the tracking number, and update the status yourself or from the company's file. Your own couriers work too.",
      },
      {
        question: "Can I use my own domain?",
        answer:
          "Yes. Your store opens at a free address such as yourstore.zimos.co, and on the plans that include it you can connect a domain you own, such as www.yourstore.com.",
      },
      {
        question: "Is the store in Arabic or in English?",
        answer:
          "Either one. Each template comes in both languages with its layout turned to suit, and the dashboard works in both too. You write your products and pages in the language you want.",
      },
      {
        question: "Can I move from another platform?",
        answer:
          "Your products, yes: upload them in an Excel or CSV file with links to their pictures, up to 2,000 at a time. Past orders and customers can't be imported.",
      },
      {
        question: "Can my team work with me?",
        answer:
          "Yes, on the plans with team accounts. You invite each person by email and choose one of six roles. The confirmation agent, for example, sees orders and customers and records the calls, and can't open your products or your profit.",
      },
      {
        question: "Is my data mine?",
        answer: "Yes. We don't sell it, and you can export your orders to Excel or CSV and your customers to CSV whenever you want.",
        link: { label: "Privacy policy", href: "/privacy" },
      },
      {
        question: "How do I cancel?",
        answer:
          "There is nothing to cancel. If you don't pay for the next period, your store keeps working until the end of the one you paid for. You can also ask for a refund within 14 days of paying, and the refund policy says when it is accepted.",
        link: { label: "Refund policy", href: "/refund-policy" },
      },
      {
        question: "Can I run my store from Claude or ChatGPT?",
        answer:
          "Yes, on the plans that include it. You connect your store once, then ask in the chat: add products, change prices and stock, edit pages or ask about your sales. ChatGPT offers this on its Business, Enterprise and Edu plans.",
        link: { label: "See an example", href: "/#assistant" },
      },
      {
        question: "How do I reach you?",
        answer: "Open a ticket from your dashboard, or write to us by email.",
        link: { label: "Contact us", href: "/contact" },
      },
    ],
  },

  final: {
    heading: "Ready to see your own store?",
    body: "Choose a template and preview it for free. Pay when you publish.",
    primaryCta: "Create your store",
    secondaryCta: "Sign in to your account",
  },
};
