import type { FeaturesCopy } from "./types";

/** The features page in English, the version written first (see types.ts for what may be said). */
export const en: FeaturesCopy = {
  meta: {
    title: "Features: Store, Orders, Shipping and Profit — Zimos",
    description:
      "What Zimos does, subject by subject: your store and its editor, products, orders and their confirmation, shipping, payments, marketing and real profit.",
  },

  hero: {
    heading: "What ZIMOS does, in full.",
    body: "Search for a feature by name, or read one subject at a time. Some features come with particular plans.",
    plansLink: "See what each plan includes",
  },

  bar: {
    navLabel: "Subjects",
    jumpLabel: "Go to a subject",
    searchLabel: "Search the features",
    searchPlaceholder: "Search features",
    openSearch: "Search",
    empty: "No feature matches that search.",
    clearSearch: "Clear the search",
  },

  sections: {
    store: {
      label: "Store",
      title: "Your store and its design",
      intro: "You design the store yourself, on its real page, and customers see it when you publish.",
      shot: "The store editor: the store's page in the middle, and beside it the list of its sections.",
      items: [
        {
          title: "Visual editor",
          body: "Click a part of the page to select it, double-click its text to write over it, and see each change as you make it.",
          also: "page builder drag and drop customize",
        },
        {
          title: "Ready templates",
          body: "Whole stores with their pages and pictures, in Arabic and English, to start from and change.",
          also: "themes design",
        },
        {
          title: "Ready sections",
          body: "Banners, rows of products, reviews, questions and more. Add one, move it, and put your words in it.",
          also: "blocks slider",
        },
        {
          title: "A layout for each screen",
          body: "Sizes and spacing are set apart for the computer, the tablet and the phone, and an element can be hidden on one of them.",
          also: "mobile responsive",
        },
        {
          title: "Drafts and versions",
          body: "Nothing changes for customers until you publish. Every publish is kept, and the pages of an older one can be brought back.",
          also: "history restore undo",
        },
        {
          title: "Your brand",
          body: "Your logo, colors and fonts on every page, with a light look and a dark one.",
          also: "colors theme dark mode",
        },
        {
          title: "Sales funnels",
          body: "A landing page, an order form, an offer after the purchase and a thank-you page, one after the other. You can split-test a step.",
          also: "checkout a/b test",
        },
        { title: "Your own domain", body: "Connect a domain you own. Its SSL certificate is issued for you.", also: "url web address" },
        {
          title: "Arabic and English",
          body: "The store runs in either language and in its direction, and you can write a second language beside the first.",
          also: "languages translation rtl",
        },
        {
          title: "Search engines (SEO)",
          body: "A search title and description for your pages, products and categories, a sitemap that keeps itself up to date, and redirects (301/302) for addresses you change.",
          also: "google",
        },
        { title: "Blog", body: "Articles in categories, on your store's own address.", also: "posts" },
        {
          title: "Store app (PWA)",
          body: "Customers can put your store on their phone's home screen, with its name and icon.",
          also: "mobile install",
        },
        { title: "WhatsApp button", body: "It floats over the page and opens a chat with your number." },
        {
          title: "Store policies",
          body: "Returns, privacy and terms, from templates that already hold your store's details.",
          also: "refund policy",
        },
        { title: "Your story in photos", body: "Photos with a title and a line of text on your About page. A tap opens them large." },
        {
          title: "More than one store",
          body: "Run several from one account. Each has its own products, team and subscription.",
          also: "multiple stores multi-store",
        },
      ],
    },

    products: {
      label: "Products",
      title: "Products and offers",
      intro: "Sizes, photos, stock and offers, each product with everything about it in one place.",
      items: [
        { title: "Unlimited products", body: "No plan limits how many you add.", also: "catalog catalogue" },
        {
          title: "Sizes and colors",
          body: "Every variant has its own price, cost, SKU, weight, picture and stock.",
          also: "variants options colours inventory",
        },
        {
          title: "Photos and video",
          body: "Drag photos in and put them in order, and they are resized for you. Add a video as a file or a link.",
          also: "images gallery media",
        },
        {
          title: "Categories within categories",
          body: "Drag to arrange them. Each has its picture, its description and its search title.",
          also: "collections",
        },
        {
          title: "Import from a file",
          body: "Bring products in from CSV, Excel or JSON, with their pictures by link.",
          also: "upload spreadsheet bulk",
        },
        { title: "Change many at once", body: "The price, status, shipping or category of every product you select.", also: "bulk edit" },
        {
          title: "Offers on a product",
          body: "Bundles at one price, a lower price for more pieces, and a countdown to the end of the offer.",
          also: "volume discount timer deal",
        },
        {
          title: "Fields the customer fills in",
          body: "A name to embroider or a photo to print, at an extra price if you set one.",
          also: "personalize personalization engraving",
        },
        { title: "Gift notes", body: "The customer writes a message that goes out with the parcel.", also: "gift message" },
        { title: "Restaurant menus", body: "Sizes and add-ons, with the price of each and how many may be chosen.", also: "food cafe modifiers" },
        {
          title: "Digital products and courses",
          body: "Files, links and codes open for the customer once the payment is recorded. Courses have chapters, lessons and a page for the student.",
          also: "ebook download",
        },
        { title: "Split tests (A/B)", body: "Show two prices or two sets of photos, and see which one sells more. The better one can take over by itself." },
        {
          title: "Reviews",
          body: "Read what customers write before it appears. A review by someone who bought the product says so.",
          also: "ratings stars testimonials",
        },
        {
          title: "Reviews from elsewhere",
          body: "Add real ones that reached you on social media, maps or WhatsApp. They stand apart under the name of their source and stay out of the stars.",
          also: "facebook testimonials",
        },
        { title: "Shop the look", body: "Points on a photo that open the products in it." },
        { title: "Customers' questions", body: "They ask on the product's page, and you answer them there.", also: "q&a" },
        {
          title: "Back in stock",
          body: "Whoever was waiting for a product gets an email or an SMS when it returns.",
          also: "restock waitlist notify",
        },
        {
          title: "Size charts and specifications",
          body: "Tables on the product's page, and a page that sets products side by side.",
          also: "size guide compare",
        },
        {
          title: "Limits and pre-orders",
          body: "Set the least or the most one customer can order, and sell a product before it arrives.",
          also: "preorder minimum maximum quantity",
        },
      ],
    },

    orders: {
      label: "Orders",
      title: "Orders and confirmation",
      intro: "Every order from the moment it arrives until it is delivered or comes back.",
      shot: "The orders page: the stages with their counts, a search field, and its orders with customer, place, products, amount and stage.",
      items: [
        {
          title: "One list for all orders",
          body: "Stages with their counts, a search by number, name or phone, and filters by governorate, payment method, source and discount code.",
        },
        { title: "Orders board (Kanban)", body: "The same orders in columns. Drag one to move it to its next stage." },
        {
          title: "Confirmation queue",
          body: "An order is held for whoever is calling about it. The answer takes one tap: confirmed, refused with a reason, no answer, or call later.",
          also: "call center phone calls",
        },
        { title: "Confirm on WhatsApp", body: "Open the customer's chat from the order, with the message already written." },
        {
          title: "Lost orders",
          body: "Who started an order and didn't finish it, and where it stopped. Send a reminder, or make it an order yourself.",
          also: "abandoned cart checkout recovery",
        },
        {
          title: "Print many together",
          body: "Waybills, invoices or the courier's handover sheet for all the orders you select.",
          also: "labels bulk print",
        },
        { title: "Order export", body: "CSV or Excel, and a separate file of accepted orders for your accountant.", also: "spreadsheet" },
        { title: "Edit before shipping", body: "Correct the address, or change the products and quantities and the total is worked out again." },
        { title: "The history of each order", body: "Who did what on it, and when." },
        {
          title: "Returns and exchanges",
          body: "Accept or refuse a return, put the pieces back in stock, or send another size in place of the first.",
          also: "refund",
        },
        { title: "Orders you enter", body: "For a customer who asks on WhatsApp or by phone.", also: "manual order" },
        { title: "Tracking page", body: "Customers follow an order with its number and their phone number.", also: "track" },
        { title: "Invoices", body: "A PDF for each order.", also: "receipt" },
      ],
    },

    shipping: {
      label: "Shipping",
      title: "Shipping and delivery",
      intro: "With a shipping company, with your own couriers, or with both.",
      items: [
        {
          title: "Shipping companies",
          body: "One is connected directly: you book from the order, print the waybill, and the status updates by itself. Any other works by its tracking number and link.",
          also: "carrier label",
        },
        {
          title: "Your shipping prices",
          body: "By governorate or by weight, free above an amount, higher for heavy products, with choices such as express or pickup.",
          also: "rates zones",
        },
        { title: "Areas within a city", body: "Each with its fee and how long delivery takes.", also: "zones" },
        { title: "Pickup from you", body: "The customer orders online and collects the parcel.", also: "click and collect" },
        { title: "Your own couriers", body: "Hand each one a delivery sheet, then settle what they collected.", also: "drivers" },
        { title: "Opening hours", body: "Outside the hours you set, the store takes no orders." },
        {
          title: "Book many together",
          body: "Before anything is sent, you see which orders lack an address or a phone number.",
          also: "bulk shipping",
        },
        {
          title: "Money still with the company",
          body: "What each shipping company owes you for delivered orders. Upload its CSV statement, and each line is matched to its order.",
          also: "settlement reconcile collection",
        },
      ],
    },

    payments: {
      label: "Payments",
      title: "Payments",
      intro: "The ways your customers pay you, and how you pay ZIMOS.",
      items: [
        { title: "Cash on delivery", body: "Ready in every store, with the amount to collect on the order and on its waybill.", also: "cod" },
        {
          title: "InstaPay and wallets",
          body: "The customer transfers, then adds the reference number and a screenshot. You accept it or refuse it before you ship.",
          also: "manual transfer mobile wallet",
        },
        {
          title: "Cards and online payment",
          body: "Through your own account with a payment gateway, so the money goes to you.",
          also: "visa mastercard credit card",
        },
        { title: "Gift cards, credit and points", body: "A customer can use them on a cash on delivery order." },
        { title: "Refunds", body: "The whole amount or part of it, with a credit note, or as credit in your store." },
        { title: "The payment of each order", body: "Shown on the order, and a filter in the list." },
        { title: "Invoices with tax", body: "At the rates you set, once you turn tax on.", also: "vat" },
        {
          title: "Paying ZIMOS",
          body: "A subscription, monthly or yearly, or a fee for each order from a balance you top up.",
          also: "price billing plan",
        },
      ],
    },

    fraud: {
      label: "Protection",
      title: "Protection from fake orders",
      intro: "Spot the orders that look wrong before you pay to ship them.",
      items: [
        {
          title: "Rules that check each order",
          body: "Repeated orders from one number or one IP address, unusual quantities, customers who often refuse delivery. A rule can mark the order, ask for a code or refuse it.",
          also: "fraud fake",
        },
        { title: "Risk level", body: "Low, medium or high with its reasons, on the orders placed in your store." },
        { title: "Phone check (OTP)", body: "The customer enters a code sent by WhatsApp or SMS before the order is placed." },
        { title: "Automated orders", body: "A hidden check stops them, and your customers never have to solve a puzzle." },
        { title: "Block list", body: "By phone number, email, device or IP address. You can import a list you already have.", also: "blacklist ban" },
        { title: "Block and cancel", body: "Both in one step, from the protection page." },
        { title: "What was stopped", body: "How many orders were refused, and an estimate of the shipping they would have cost you." },
      ],
    },

    customers: {
      label: "Customers",
      title: "Customers and loyalty",
      intro: "Know who buys from you, and give them a reason to come back.",
      items: [
        { title: "Customer list", body: "Search and tags, and each customer's addresses and past orders.", also: "crm" },
        { title: "Saved groups", body: "Keep a filter as a group, and write to that group later.", also: "segments" },
        { title: "Groups by buying habits (RFM)", body: "Your best customers, the ones slipping away and the ones you have lost.", also: "segments" },
        { title: "Customer accounts", body: "They sign in with a code in place of a password, and find their orders and their wishlist." },
        {
          title: "Points and VIP tiers",
          body: "Points for every purchase, and tiers with discounts, free shipping or more points.",
          also: "loyalty rewards program",
        },
        { title: "Store credit", body: "An amount you give a customer to spend in your store." },
        { title: "Refer a friend", body: "A reward for the customer and for the friend they bring.", also: "referral" },
        { title: "Gift cards", body: "You sell them in your store, and they are used in it." },
      ],
    },

    marketing: {
      label: "Marketing",
      title: "Marketing and offers",
      intro: "See which ad brought each order, and give visitors a reason to finish it.",
      shot: "The ad spend page for the sample store: spend, delivered orders, the true cost of each and the true return, then a table of campaigns.",
      items: [
        {
          title: "Ad pixels",
          body: "Meta, TikTok, Snapchat, Google, Tag Manager and Clarity, for the whole store, a funnel or a product.",
          also: "facebook instagram tracking",
        },
        {
          title: "Events from the server (Conversions API)",
          body: "Purchases reach Meta, TikTok, Snapchat and GA4 from the server as well as from the customer's browser.",
          also: "facebook capi server-side tracking",
        },
        {
          title: "Where each order came from",
          body: "The first and the last link the customer came through, with its campaign and its UTM tags.",
          also: "attribution",
        },
        {
          title: "Discount codes",
          body: "A percentage, an amount, free shipping or an extra piece, limited by date, hour, product, customer or number of uses. Each code has a report and a link that applies it.",
          also: "coupon coupons promo code voucher",
        },
        { title: "Automatic discounts", body: "Taken off without a code when the cart meets your condition.", also: "coupon" },
        { title: "Cart rewards", body: "A bar in the cart shows how much more brings free shipping or a discount." },
        {
          title: "Email campaigns",
          body: "Write to customers who agreed to hear from you, all of them or one group, now or at a time you choose. Every email has a link to unsubscribe.",
          also: "newsletter mailing",
        },
        {
          title: "Offers that raise the order",
          body: "Bundles, an extra in the order form (order bump), an offer after the purchase (upsell), products that go together, and a window for a visitor about to leave.",
          also: "cross-sell popup",
        },
        { title: "Recent sales", body: "Small notices of orders that really happened, with a first name and a governorate." },
        { title: "Newsletter", body: "A sign-up form that can give a discount code in return.", also: "email subscribers" },
        { title: "Referral links", body: "A link for each marketer you work with, and the orders it brought.", also: "affiliate influencer" },
        {
          title: "Product feed",
          body: "A link that keeps your catalog up to date on Meta, Google, TikTok and Snapchat.",
          also: "facebook catalog",
        },
        {
          title: "Ready automations",
          body: "Messages for a new order, a shipped one, the courier on the way, a delivery with a request for a review, and a cart left behind. On WhatsApp they use templates Meta approves.",
          also: "abandoned cart workflow flow",
        },
        {
          title: "Your own automations",
          body: "You choose what starts them, the conditions and the steps: WhatsApp, email, SMS, a tag or a webhook.",
          also: "workflow flow",
        },
      ],
    },

    reports: {
      label: "Reports",
      title: "Reports and profit",
      intro: "What you sold, what was delivered, and what is left for you.",
      shot: "The real profit page for the sample store: net profit, margin and delivery rate, then a statement that takes each cost off the delivered revenue.",
      items: [
        { title: "Sales", body: "Sales, orders, conversion and average order value, against the period before.", also: "statistics analytics aov" },
        {
          title: "Real profit",
          body: "Delivered revenue less product cost, shipping, returns, fees and ads. It also shows the most you can spend on ads for an order before it loses money.",
          also: "net profit margin loss",
        },
        {
          title: "Where sales come from",
          body: "The return on what you spent on ads, and the cost of each delivered order.",
          also: "roas attribution cpa",
        },
        {
          title: "Detailed reports",
          body: "Products, customers, delivery by governorate and shipping company, stock that isn't moving, reasons for returns and the busiest hours.",
          also: "analytics",
        },
        { title: "Visits", body: "Who came, from where, and who is in the store now.", also: "visitors traffic analytics live" },
        { title: "Reports by email", body: "Daily or weekly, at the hour you choose." },
        { title: "Ad spend", body: "Type it in, or import it from a CSV file.", also: "ad cost budget" },
        { title: "Report export", body: "Most reports download as CSV.", also: "excel spreadsheet" },
      ],
    },

    notifications: {
      label: "Messages",
      title: "Notifications and WhatsApp",
      intro: "What your team is told, and what your customers receive.",
      items: [
        {
          title: "Notifications in the dashboard",
          body: "New orders, suspicious ones and service alerts, with a sound when an order comes in.",
          also: "alerts",
        },
        { title: "Each member's choice", body: "Everyone in the team decides what they are notified of." },
        {
          title: "One WhatsApp inbox for the team",
          body: "Everyone answers from your number. A chat is assigned to one person, and replies you use often are saved.",
          also: "shared inbox live chat",
        },
        {
          title: "Confirm by button",
          body: "The customer confirms or cancels from the WhatsApp message itself. It needs your own number and a template Meta approves.",
        },
        { title: "Emails to customers", body: "Order received, shipped, cancelled, refunded or left behind, each from a template you can edit." },
      ],
    },

    team: {
      label: "Team",
      title: "Team and account",
      intro: "Each person opens the pages of their own work.",
      items: [
        { title: "Invitations and activity log", body: "Invite people by email, and see who changed what and when.", also: "staff audit log" },
        {
          title: "Signing in",
          body: "With a password or a Google account, and a second step by email or an authenticator app if you want one.",
          also: "login two-factor two-step security",
        },
        { title: "Quick search", body: "Open any page or setting of the dashboard by its name." },
        { title: "Support and ideas", body: "Open a ticket from the dashboard, or suggest a feature.", also: "help contact" },
        { title: "The dashboard your way", body: "In Arabic or English, light or dark." },
      ],
    },

    developers: {
      label: "Developers",
      title: "For developers",
      intro: "Connect the store to the systems you already have.",
      items: [
        {
          title: "Public API",
          body: "Orders, products, stock, customers, discounts and shipping areas, documented with Swagger.",
          also: "integration rest",
        },
        { title: "Webhooks", body: "Signed, and sent again when your server doesn't answer.", also: "integration zapier" },
        { title: "API keys", body: "Each one opens only what you allow it to read or change." },
        {
          title: "Claude and ChatGPT",
          body: "Connect your store to either one, then ask in the chat to add a product, change a price or a page, or tell you your sales.",
          also: "mcp gpt assistant",
        },
      ],
    },
  },

  roles: {
    title: "Six ready roles",
    names: {
      owner: "Owner",
      manager: "Store manager",
      editor: "Editor",
      operator: "Order operator",
      agent: "Confirmation agent",
      accountant: "Accountant",
    },
    areas: {
      orders: "Orders and shipping",
      calls: "Confirmation calls",
      catalogue: "Products and pages",
      publish: "Publishing",
      reports: "Reports and profit",
      billing: "Plan and payments",
    },
    and: ", ",
    everything: "Everything",
    also: "staff permissions employees",
  },

  shotNote: {
    live: "Khatab Group's own store on ZIMOS. Its customers' names and phones are hidden.",
    sample: "A real screen of ZIMOS. The store, its customers and its figures are samples.",
  },
};
