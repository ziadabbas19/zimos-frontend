/**
 * Features that ship switched off and are turned on per deploy with a build
 * variable. Anything but the exact string "true" leaves a feature off, and
 * off means the dashboard shows nothing of it.
 */

/**
 * Merchant-owned domains: the Domains tab in Store settings and its setup step.
 * Turn on only once the API runs with its own CUSTOM_DOMAINS_ENABLED: while that
 * is off the API answers every domains route with 404 and the tab says the
 * feature is not available. The storefront's CUSTOM_DOMAINS_ENABLED goes on with them.
 */
export const CUSTOM_DOMAINS_ENABLED = import.meta.env.VITE_CUSTOM_DOMAINS_ENABLED === "true";

/**
 * The AI features: AI studio, the AI description, translation and funnel
 * helpers, and the WhatsApp reply bot. Off, every entry point is hidden and
 * /ai and /inbox/bot go home. Turn on only once the API runs with AI_ENABLED.
 */
export const AI_ENABLED = import.meta.env.VITE_AI_ENABLED === "true";

/*
 * Screens ported from the zimos-additions branch, one switch per group. Each
 * pairs with the API switch of the same name without the VITE_ prefix and is
 * turned on only after that API part is live. Until a group's screens land,
 * its switch hides nothing because nothing reads it yet.
 */

/** Two-step sign-in: the code step at sign-in, its part of Security in Settings (the section itself is always there), backup codes, and the console reset. */
export const TWO_FACTOR_ENABLED = import.meta.env.VITE_TWO_FACTOR_ENABLED === "true";

/** Sending a store's other domains to its primary one. Shown only when CUSTOM_DOMAINS_ENABLED is on too. */
export const DOMAIN_REDIRECT_ENABLED = import.meta.env.VITE_DOMAIN_REDIRECT_ENABLED === "true";

/** Size charts: the list, the editor, and the chart on product pages. */
export const SIZE_CHARTS_ENABLED = import.meta.env.VITE_SIZE_CHARTS_ENABLED === "true";

/** Shoppers' questions on products, and the team's answers. */
export const PRODUCT_QUESTIONS_ENABLED = import.meta.env.VITE_PRODUCT_QUESTIONS_ENABLED === "true";

/** Product specifications: the shared list and the table on product pages. */
export const PRODUCT_SPECS_ENABLED = import.meta.env.VITE_PRODUCT_SPECS_ENABLED === "true";

/** "Tell me when it is back" sign-ups on sold-out products (email only, no push). */
export const STOCK_ALERTS_ENABLED = import.meta.env.VITE_STOCK_ALERTS_ENABLED === "true";

/**
 * Stock locations and transfers between them (Products → Locations, Transfers, and
 * "Stock by location" on a product). Turn on with the API's STORE_FEATURES
 * stock_locations; off, none of it shows and the API answers 404.
 */
export const STOCK_LOCATIONS_ENABLED = import.meta.env.VITE_STOCK_LOCATIONS_ENABLED === "true";

/**
 * The "HTML code" section in the store and funnel editors: the merchant's own
 * HTML and CSS, drawn in a frame of its own. Turn on with the API's
 * STORE_FEATURES html_blocks; off, the library does not offer it and the API
 * answers 404.
 */
export const HTML_BLOCKS_ENABLED = import.meta.env.VITE_HTML_BLOCKS_ENABLED === "true";

/**
 * Kept copies of the store beside it in the Store editor: each edited on its
 * own and published in the live one's place. Turn on with the API's
 * STORE_FEATURES store_copies; off, a store's other sites are listed as before
 * and the API answers 404.
 */
export const STORE_COPIES_ENABLED = import.meta.env.VITE_STORE_COPIES_ENABLED === "true";

/** Taking orders for products not in stock yet. */
export const PREORDERS_ENABLED = import.meta.env.VITE_PREORDERS_ENABLED === "true";

/** Closing the store for a holiday, with a notice to shoppers. */
export const HOLIDAY_MODE_ENABLED = import.meta.env.VITE_HOLIDAY_MODE_ENABLED === "true";

/** Redirects from old store addresses to new ones. */
export const URL_REDIRECTS_ENABLED = import.meta.env.VITE_URL_REDIRECTS_ENABLED === "true";

/** Least and most a shopper may buy of a product. */
export const PURCHASE_LIMITS_ENABLED = import.meta.env.VITE_PURCHASE_LIMITS_ENABLED === "true";

/** Gift wrap and a gift message at checkout. */
export const GIFT_OPTIONS_ENABLED = import.meta.env.VITE_GIFT_OPTIONS_ENABLED === "true";

/** Gift cards: issuing, balances, and paying with one at checkout. */
export const GIFT_CARDS_ENABLED = import.meta.env.VITE_GIFT_CARDS_ENABLED === "true";

/** The store blog: posts, categories, and the blog pages. */
export const BLOG_ENABLED = import.meta.env.VITE_BLOG_ENABLED === "true";

/** The messages a customer was sent about an order (email, SMS, WhatsApp) on its timeline, and whether each arrived. */
export const ORDER_MESSAGES_ENABLED = import.meta.env.VITE_ORDER_MESSAGES_ENABLED === "true";

/** The language each order email is sent in. */
export const ORDER_EMAIL_LOCALES_ENABLED = import.meta.env.VITE_ORDER_EMAIL_LOCALES_ENABLED === "true";

/** Addresses that stopped receiving email (bounces and complaints). */
export const EMAIL_SUPPRESSIONS_ENABLED = import.meta.env.VITE_EMAIL_SUPPRESSIONS_ENABLED === "true";

/** Custom headers on outgoing webhooks. */
export const WEBHOOK_HEADERS_ENABLED = import.meta.env.VITE_WEBHOOK_HEADERS_ENABLED === "true";

/**
 * Tills and kitchens on the public API: the API key option for the order's
 * kitchen status (orders:pos_status). Turn on with the API's PUBLIC_API_ACK_ENABLED.
 */
export const PUBLIC_API_ACK_ENABLED = import.meta.env.VITE_PUBLIC_API_ACK_ENABLED === "true";

/**
 * AI assistants connected to the store (Settings → Developers, and the page
 * they send the merchant to). Turn on with the API's MCP_ENABLED.
 */
export const MCP_ENABLED = import.meta.env.VITE_MCP_ENABLED === "true";

/**
 * Each menu choice's code in the merchant's till, sent with the order's
 * options to integrations. Turn on with the API's ORDER_PAYLOAD_OPTIONS_ENABLED.
 */
export const ORDER_PAYLOAD_OPTIONS_ENABLED = import.meta.env.VITE_ORDER_PAYLOAD_OPTIONS_ENABLED === "true";

/**
 * Product combos (Offers → Combos): different products sold together at one
 * price — the list, the editor with its live price, and the tool card on the
 * offers hub. Off: no card, no route (/offers/combos goes back to the offers
 * hub). An order that holds a combo shows its lines under the combo's name
 * either way, since that comes from the order itself. Turn on once the API
 * runs with PRODUCT_COMBOS_ENABLED.
 */
export const PRODUCT_COMBOS_ENABLED = import.meta.env.VITE_PRODUCT_COMBOS_ENABLED === "true";

/**
 * Cart rewards (Offers → Cart rewards): spend thresholds that unlock a
 * discount or free shipping, shown to shoppers as a progress bar in the cart —
 * the settings, their live preview and the tool card on the offers hub. Off:
 * no card, no route (/offers/cart-rewards goes back to the offers hub). An
 * order given a reward shows it either way, since that comes from the order
 * itself. Turn on once the API runs with CART_REWARDS_ENABLED.
 */
export const CART_REWARDS_ENABLED = import.meta.env.VITE_CART_REWARDS_ENABLED === "true";

/**
 * The orders report and the products report (Analytics → Orders report /
 * Products report): KPIs against the previous period, the daily trend, the
 * breakdowns and the orders behind them; top and slow products, products
 * with no sales and the stock running out — each with a CSV. Off: no menu
 * entries, no search entries, and their addresses go to /analytics. Turn on
 * once the API runs with STORE_FEATURES order_product_reports.
 */
export const ORDER_PRODUCT_REPORTS_ENABLED = import.meta.env.VITE_ORDER_PRODUCT_REPORTS_ENABLED === "true";

/**
 * The Analytics page as a board of cards (pages/analytics/board): the numbers
 * and charts a member arranges, "All reports" with its explorer, and the
 * store's monthly targets. Off: the page keeps its six figures and their
 * chart, no search entry, and /analytics/explore goes to /analytics. Turn on
 * once the API runs with STORE_FEATURES analytics_board.
 */
export const ANALYTICS_BOARD_ENABLED = import.meta.env.VITE_ANALYTICS_BOARD_ENABLED === "true";

/**
 * Reading the analytics in another currency at the store's own rates: the
 * rates under Settings → Time zone and invoices, and a currency switch on the
 * board, "All reports" and each list report, kept in the address (?currency=)
 * as the dates are. It takes the place of each member's own rate on the board.
 * Off: the board keeps that member's rate and Settings shows no rates. Turn on
 * once the API runs with STORE_FEATURES report_currencies.
 */
export const REPORT_CURRENCIES_ENABLED = import.meta.env.VITE_REPORT_CURRENCIES_ENABLED === "true";

/**
 * Email campaigns (Marketing → Email campaigns): emails to the store's own
 * customers who agreed to marketing — the audience, a block editor with a
 * desktop and phone preview, a test to yourself, send now or later, the
 * quota and the numbers afterwards. Off: no menu entry, no search entry, no
 * route. Turn on once the API runs with EMAIL_CAMPAIGNS_ENABLED.
 */
export const EMAIL_CAMPAIGNS_ENABLED = import.meta.env.VITE_EMAIL_CAMPAIGNS_ENABLED === "true";

/** The block designer for order emails. */
export const ORDER_EMAIL_DESIGN_ENABLED = import.meta.env.VITE_ORDER_EMAIL_DESIGN_ENABLED === "true";

/** Shopper accounts and wishlists: the settings here and the account pages in the store. */
export const SHOPPER_ACCOUNTS_ENABLED = import.meta.env.VITE_SHOPPER_ACCOUNTS_ENABLED === "true";

/** Loyalty points. Needs SHOPPER_ACCOUNTS_ENABLED. */
export const LOYALTY_ENABLED = import.meta.env.VITE_LOYALTY_ENABLED === "true";

/** VIP tiers. Needs SHOPPER_ACCOUNTS_ENABLED. */
export const VIP_TIERS_ENABLED = import.meta.env.VITE_VIP_TIERS_ENABLED === "true";

/** Store credit. Needs SHOPPER_ACCOUNTS_ENABLED. */
export const STORE_CREDIT_ENABLED = import.meta.env.VITE_STORE_CREDIT_ENABLED === "true";

/**
 * "Refer & earn" (/referrals): a store owner's own code and what it earned
 * them, and the invite link's code kept through sign-up. Turn on with the
 * API's STORE_FEATURES merchant_referrals; off, no menu entry, no page, and
 * the link's code is ignored.
 */
export const MERCHANT_REFERRALS_ENABLED = import.meta.env.VITE_MERCHANT_REFERRALS_ENABLED === "true";

/** Shoppers inviting friends. Needs SHOPPER_ACCOUNTS_ENABLED. */
export const CUSTOMER_REFERRALS_ENABLED = import.meta.env.VITE_CUSTOMER_REFERRALS_ENABLED === "true";

/** Returns and exchanges that shoppers request themselves. */
export const SHOPPER_RETURNS_ENABLED = import.meta.env.VITE_SHOPPER_RETURNS_ENABLED === "true";

/** Shipment tracking through an outside tracking service. */
export const TRACKING_PROVIDERS_ENABLED = import.meta.env.VITE_TRACKING_PROVIDERS_ENABLED === "true";

/** The X, Reddit, Microsoft and Pinterest pixels, and the GTM container. */
export const AD_PIXELS_ENABLED = import.meta.env.VITE_AD_PIXELS_ENABLED === "true";

/** Store reports, scheduled reports, and customer segments (RFM): the backend's store_reports, scheduled_reports and rfm, all three on. */
export const STORE_REPORTS_ENABLED = import.meta.env.VITE_STORE_REPORTS_ENABLED === "true";

/**
 * The lost orders page's "When a checkout counts as lost" tool: the minutes of
 * silence after which a checkout is listed as lost, saved on the store
 * (`settings.fraud_rules.abandoned_after_minutes`, which the API already
 * takes from a role with workspace.manage). Off: the tool is not offered and
 * the store keeps the value it has (15 minutes unless it was set).
 */
export const LOST_ORDER_TIMING_ENABLED = import.meta.env.VITE_LOST_ORDER_TIMING_ENABLED === "true";

/**
 * The confirmation queue's calling station: one order on the screen at a time
 * with the result of the call as one press, the next order coming by itself.
 * On: a role that takes calls gets it on the waiting tab (and a switch back to
 * the list). Off: the queue is the list for everyone, as it always was. Both
 * make the same requests; the station claims an order when Call, WhatsApp or a
 * result is pressed.
 */
export const CONFIRMATION_STATION_ENABLED = import.meta.env.VITE_CONFIRMATION_STATION_ENABLED === "true";

/**
 * Payment disputes (Orders → Disputes): chargebacks on online payments as the
 * merchant records them from the gateway's dashboard — the list with each
 * deadline, recording one from the order page, its status until it is won or
 * lost, and the disputes reports and board card in Analytics. Off: no tab, no
 * route, nothing on the order page, no report. Turn on once the API runs with
 * STORE_FEATURES payment_disputes.
 */
export const PAYMENT_DISPUTES_ENABLED = import.meta.env.VITE_PAYMENT_DISPUTES_ENABLED === "true";

/**
 * Point of sale (Orders → Point of sale): a till in the dashboard. A member picks
 * the location they sell from, rings up the products, takes cash or records a
 * card taken on the shop's own machine, and prints the receipt. The sale is an
 * order (source "pos"), paid and handed over, its units taken from that location.
 * Analytics gains till sales by location and by member, and a board card. Off: no
 * entry, no route, no report. Turn on once the API runs with STORE_FEATURES pos.
 */
export const POS_ENABLED = import.meta.env.VITE_POS_ENABLED === "true";

/*
 * Our own additions to the website builder. No API switch pairs with this one:
 * what it writes goes into the page's own props, which the API keeps as they are.
 */

/**
 * The picture slider's newer settings in the website editor: where the text
 * sits on a phone, the veil over the picture, and a background video. Turn on
 * together with the storefront's NEXT_PUBLIC_HERO_MEDIA_ENABLED, which is what draws them.
 */
export const HERO_MEDIA_ENABLED = import.meta.env.VITE_HERO_MEDIA_ENABLED === "true";

/**
 * The Store look's "Navigation" choice in the website editor: the bar across
 * the top, which every store has, or a column beside the page on a wide
 * screen. It is saved with the look (`themeSettings.header.layout`), which the
 * API keeps as it is. Off: the choice is not offered, and a store keeps
 * whichever layout it has saved. Turn on together with the storefront's
 * NEXT_PUBLIC_STORE_SIDEBAR_ENABLED, which is what draws the column.
 */
export const STORE_SIDEBAR_ENABLED = import.meta.env.VITE_STORE_SIDEBAR_ENABLED === "true";

/**
 * A shape for new pictures in the website editor: a block added from the
 * library gives its full-width pictures a 4:3 box (the `ratio` the storefront
 * already reads), so whatever file the merchant then puts in fills that box
 * instead of stretching the section to the file's own height. Off: a new
 * picture names no shape and keeps the file's own, as before. Pages already
 * saved are never touched either way, and a picture that is given a size
 * (an icon, a logo) keeps its own shape. No storefront or API switch pairs
 * with it: it only decides what the editor writes for a new block.
 */
export const PICTURE_SHAPE_DEFAULT_ENABLED = import.meta.env.VITE_PICTURE_SHAPE_DEFAULT_ENABLED === "true";

/**
 * The website editor offers only the imported templates' bands ("xs" looks):
 * the side library lists those and the basic elements, and Zimos's own ready
 * styles, store themes and the store theme row are not shown. Pages that use
 * Zimos's own blocks keep them and can still be edited; nothing is deleted.
 * Off: every block, style and theme is offered as before, and a store that
 * wears an imported template also finds that template's bands in the library.
 * No storefront or API switch pairs with it.
 */
export const XS_ONLY_ENABLED = import.meta.env.VITE_XS_ONLY_ENABLED === "true";

/**
 * ZIMOS's social accounts on the support page come from the console's
 * "Platform settings" (the API's public GET /platform-settings/public) instead
 * of the list in packages/ui/src/social-links/config.ts. Off: that list, as
 * before. On, the code's list is still what shows when the API is off, down or
 * the links were never saved. Turn on once the API runs with
 * PLATFORM_SETTINGS_ENABLED.
 */
export const PLATFORM_SETTINGS_ENABLED = import.meta.env.VITE_PLATFORM_SETTINGS_ENABLED === "true";

/**
 * Visitors (Analytics → Visitors): the store's own visitors — where they came
 * from, their governorate (approximate from the IP, then from their order),
 * device, time on each page and product, the funnel, campaigns with cost per
 * order, and how orders ended per governorate. Off, no menu entry and no
 * route. Filled by the API's TRAFFIC_DETAILS_ENABLED and the storefront's
 * NEXT_PUBLIC_DWELL_TRACKING_ENABLED.
 */
export const VISITORS_ENABLED = import.meta.env.VITE_VISITORS_ENABLED === "true";

/**
 * Live updates: one connection to the API's live updates (its REALTIME_ENABLED)
 * for the whole dashboard. A new, paid or moved order refreshes the orders
 * list, the counts and the Confirmation queue badge at once, with a toast and
 * the new-order sound when the teammate turned it on (Settings → My
 * notifications). While the connection is down they are read every 30
 * seconds instead. Off: no connection, and every screen polls as it always
 * has. Turn on only once the API runs with REALTIME_ENABLED.
 */
export const REALTIME_ENABLED = import.meta.env.VITE_REALTIME_ENABLED === "true";

/**
 * Device notifications (Web Push): "Notifications on this device" and "My
 * devices" in Settings → My notifications, the "Push" column there, the
 * install advice (a banner on an iPhone or iPad), the app's manifest and its
 * service worker (public/sw.js, notifications only — no fetch handler, no
 * cache). Shown only while the API's /me/push/config answers too (its
 * PUSH_ENABLED and VAPID keys): a 404 there hides all of it. Off: none of it,
 * the "Push" column stays hidden even if the API offers it, and a service
 * worker a browser kept from an earlier build is unregistered (lib/push).
 */
export const PUSH_ENABLED = import.meta.env.VITE_PUSH_ENABLED === "true";

/**
 * Tells the marketing site whether this browser is signed in (lib/signedInHint), for
 * the console's Site visits. Turn on with the API's SITE_VISITOR_DETAILS_ENABLED.
 */
export const SITE_VISITOR_DETAILS_ENABLED = import.meta.env.VITE_SITE_VISITOR_DETAILS_ENABLED === "true";

/**
 * Orders list: how likely each order is to be delivered, from its phone's
 * record on every store and in the orders kept from before Zimos. Turn on
 * with the API's STORE_FEATURES delivery_odds. Off: the list as before.
 */
export const DELIVERY_ODDS_ENABLED = import.meta.env.VITE_DELIVERY_ODDS_ENABLED === "true";

/**
 * A product's page: every change to its stock, newest first (the order it
 * was for, who did it). Turn on with the API's STORE_FEATURES stock_history.
 */
export const STOCK_HISTORY_ENABLED = import.meta.env.VITE_STOCK_HISTORY_ENABLED === "true";

/**
 * Products: the row of tabs over the products shows what most stores sell
 * from. Digital products, courses and shoppable images leave the row; their
 * pages stay, opened from search or a link, and the row names one while it
 * is the page open. Dashboard only, no API switch. Off: every tab as before.
 */
export const FEWER_PRODUCT_TABS_ENABLED = import.meta.env.VITE_FEWER_PRODUCT_TABS_ENABLED === "true";

/**
 * The plain look: a white page, cards in one colour with no shadow, and no
 * glow colours to pick in Settings → Language and look (theme/plain.css).
 * Dashboard only, no API switch. Off: the glass with its pools and shades.
 */
export const PLAIN_LOOK_ENABLED = import.meta.env.VITE_PLAIN_LOOK_ENABLED === "true";

/**
 * Every store light: the storefront's NEXT_PUBLIC_ALWAYS_LIGHT_ENABLED. Set it
 * together with that one, so Site settings stops offering a dark look and a
 * light/dark button the store no longer draws. Off: both are offered.
 */
export const STORE_ALWAYS_LIGHT_ENABLED = import.meta.env.VITE_STORE_ALWAYS_LIGHT_ENABLED === "true";

/**
 * The compact view: the dashboard opens at 90% of its size, on a computer and
 * on a phone, so more of a page is in sight (theme/compact.css).
 * Dashboard only, no API switch. Off: full size everywhere.
 */
export const COMPACT_VIEW_ENABLED = import.meta.env.VITE_COMPACT_VIEW_ENABLED === "true";

/**
 * The help assistant (components/help/HelpChat.tsx): a button in the corner of
 * every page that answers the merchant's common questions with the steps, a
 * picture of the page and the page itself. Dashboard only, no API switch.
 */
export const HELP_CHAT_ENABLED = import.meta.env.VITE_HELP_CHAT_ENABLED === "true";

/**
 * The help assistant answering typed questions itself (modules/assistant in the
 * API): it understands them however they are written, remembers the
 * conversation and reads the store. Shown only with HELP_CHAT_ENABLED. Off, or
 * while the API cannot answer, the written answers do. Turn on only once the
 * API runs with ASSISTANT_ENABLED and its key.
 */
export const ASSISTANT_ENABLED = import.meta.env.VITE_ASSISTANT_ENABLED === "true";

/**
 * The assistant's game, "Run, Zimo!" (components/help/game): he offers it in his
 * conversation, to a merchant who is bored or asks to play. Shown only with
 * HELP_CHAT_ENABLED. The best score stays on the device. Dashboard only, no API
 * switch. Off: he never speaks of it.
 */
export const HELP_GAME_ENABLED = import.meta.env.VITE_HELP_GAME_ENABLED === "true";

/**
 * Fewer requests for the same answers (lib/requestCache): the plan's features,
 * read on every page, are kept like the store's access; the setup guide and the
 * funnels, read by three parts of the home page one after the other, for a
 * minute. A save still forgets everything kept. Dashboard only, no API switch.
 * Off: those reads ask the server each time, as before.
 */
export const FEWER_REQUESTS_ENABLED = import.meta.env.VITE_FEWER_REQUESTS_ENABLED === "true";

/**
 * The app library (pages/apps): every courier, gateway, pixel, assistant and
 * outside system the store can connect, and the features of Zimos it can add
 * or remove, in one place. Turn on only once the API runs with STORE_FEATURES
 * apps. Off: no Apps in the menu, and every feature shows as before.
 */
export const APPS_ENABLED = import.meta.env.VITE_APPS_ENABLED === "true";

/**
 * Several accounts signed in on one device (lib/savedAccounts): signing in to
 * another keeps the first, and the account menu and the sign-in page switch
 * between them. Dashboard only, no API switch; how long an unused account stays
 * signed in is the API's SESSION_TTL_DAYS. Off: one account at a time.
 */
export const MULTI_ACCOUNT_ENABLED = import.meta.env.VITE_MULTI_ACCOUNT_ENABLED === "true";

/**
 * A new store opens on the template of its trade, already published
 * (pages/website/gallery/starterStore.ts), instead of the bare page that
 * stands in for a store with no site. Dashboard only, no API switch.
 */
export const STARTER_STORE_ENABLED = import.meta.env.VITE_STARTER_STORE_ENABLED === "true";
