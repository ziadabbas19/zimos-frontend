import type { Messages } from "@/i18n/LocaleContext";

/**
 * The script a merchant pastes into their own Google Sheet (Extensions → Apps
 * Script) and deploys as a web app: Zimos posts every order event to its
 * address, and it keeps one row an order. No Google sign-in on our side, so
 * nothing of the merchant's Google account is ever held here.
 *
 * What it takes care of:
 *   - Apps Script cannot read headers, so our signature is no use to it: the
 *     address carries a long random token instead, compared with the one
 *     written into the script.
 *   - An event may come twice, or late: a row is found by the order's id and
 *     an older event never writes over a newer one.
 *   - Everything the shopper typed is written as text (a leading apostrophe):
 *     "010…" keeps its zero, and "=…" in a name is not a formula.
 *   - It writes only its own columns, so notes the merchant adds after them stay.
 *
 * Only events about an order are sent (SHEET_EVENTS); the test event makes the
 * page with its headings, so the merchant sees at once that it works.
 */
export const SHEET_EVENTS = ["order.created", "order.updated", "order.status_changed"];

/** The page made in the merchant's sheet, its headings and the words in its cells, in the language they read. */
export const SHEET_STRINGS = {
  en: {
    page: "Zimos orders",
    id: "Order id",
    order: "Order",
    date: "Date",
    status: "Status",
    customer: "Customer",
    phone: "Phone",
    province: "Governorate",
    city: "City",
    address: "Address",
    items: "Items",
    pieces: "Pieces",
    subtotal: "Subtotal",
    shipping: "Shipping",
    discount: "Discount",
    total: "Total",
    paid: "Paid",
    currency: "Currency",
    payment: "Payment",
    notes: "Notes",
    updated: "Last update",
    awaiting_payment: "Awaiting payment",
    pending_confirmation: "To confirm",
    needs_follow_up: "Needs follow-up",
    ready_to_ship: "Ready to ship",
    shipped: "Shipped",
    out_for_delivery: "Out for delivery",
    delivery_failed: "Delivery failed",
    delivered: "Delivered",
    returned: "Returned",
    cancelled: "Cancelled",
    cod: "Cash on delivery",
  },
  ar: {
    page: "طلبات Zimos",
    id: "معرّف الطلب",
    order: "الطلب",
    date: "التاريخ",
    status: "الحالة",
    customer: "العميل",
    phone: "الهاتف",
    province: "المحافظة",
    city: "المدينة",
    address: "العنوان",
    items: "المنتجات",
    pieces: "عدد القطع",
    subtotal: "قيمة المنتجات",
    shipping: "الشحن",
    discount: "الخصم",
    total: "الإجمالي",
    paid: "المدفوع",
    currency: "العملة",
    payment: "طريقة الدفع",
    notes: "ملاحظات",
    updated: "آخر تحديث",
    awaiting_payment: "بانتظار الدفع",
    pending_confirmation: "بانتظار التأكيد",
    needs_follow_up: "يحتاج متابعة",
    ready_to_ship: "جاهز للشحن",
    shipped: "تم الشحن",
    out_for_delivery: "خرج للتوصيل",
    delivery_failed: "فشل التوصيل",
    delivered: "تم التوصيل",
    returned: "مرتجع",
    cancelled: "ملغي",
    cod: "الدفع عند الاستلام",
  },
} satisfies Messages;

type SheetWords = Record<keyof (typeof SHEET_STRINGS)["en"], string>;

const COLUMNS = ["id", "order", "date", "status", "customer", "phone", "province", "city", "address", "items", "pieces", "subtotal", "shipping", "discount", "total", "paid", "currency", "payment", "notes", "updated"] as const;
/** The words that stand for a value of ours in a cell. */
const VALUES = ["awaiting_payment", "pending_confirmation", "needs_follow_up", "ready_to_ship", "shipped", "out_for_delivery", "delivery_failed", "delivered", "returned", "cancelled", "cod"] as const;

/** The currencies whose amounts are not in hundredths, by the digits after the point (ISO 4217): the script has no list of its own to ask. */
const DIGITS = {
  ...Object.fromEntries(["BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"].map((code) => [code, 0])),
  ...Object.fromEntries(["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"].map((code) => [code, 3])),
};

/** 48 hex characters: what tells the script a post is ours. */
export function newSheetToken(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** A deployed web app's address, a Google Workspace domain's included ("/a/macros/shop.com/s/…"). The "/dev" one works only for its owner. */
const WEB_APP = /^https:\/\/script\.google\.com\/(a\/)?macros\/([^/\s?]+\/)?s\/[\w-]+\/exec$/;

export function isWebAppUrl(url: string): boolean {
  return WEB_APP.test(url.trim());
}

export function sheetScript(token: string, words: SheetWords, rtl: boolean): string {
  const labels = Object.fromEntries(VALUES.map((value) => [value, words[value]]));
  return `// Zimos → Google Sheets
const TOKEN = ${JSON.stringify(token)};
const PAGE = ${JSON.stringify(words.page)};
const HEADINGS = ${JSON.stringify(COLUMNS.map((column) => words[column]))};
const WORDS = ${JSON.stringify(labels)};
const DIGITS = ${JSON.stringify(DIGITS)};

function doPost(e) {
  if (!e || !e.parameter || e.parameter.token !== TOKEN) throw new Error('Wrong token');
  const event = JSON.parse(e.postData.contents);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = page();
    if (event.data && event.data.order) write(sheet, event);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function page() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const found = book.getSheetByName(PAGE);
  if (found) return found;
  const sheet = book.insertSheet(PAGE);
  sheet.getRange(1, 1, 1, HEADINGS.length).setValues([HEADINGS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.setRightToLeft(${rtl});
  sheet.hideColumns(1);
  return sheet;
}

function write(sheet, event) {
  const o = event.data.order;
  const at = new Date(event.createdAt);
  const old = sheet.getRange(1, 1, sheet.getLastRow(), 1).createTextFinder(o.id).matchEntireCell(true).findNext();
  const row = old ? old.getRow() : sheet.getLastRow() + 1;
  if (old) {
    const last = sheet.getRange(row, HEADINGS.length).getValue();
    if (last && new Date(last) > at) return;
  }
  const who = o.contact || {};
  const where = o.shippingAddress || {};
  const items = o.items || [];
  const sums = o.amounts || {};
  sheet.getRange(row, 1, 1, HEADINGS.length).setValues([[
    text(o.id),
    text(o.orderNumber),
    new Date(o.createdAt),
    text(WORDS[o.stage] || o.stage),
    text(who.fullName),
    text(who.phone),
    text(where.province),
    text(where.city),
    text(where.addressLine),
    text(items.map(function (i) { return i.quantity + ' × ' + i.name + options(i); }).join('\\n')),
    items.reduce(function (n, i) { return n + i.quantity; }, 0),
    money(sums.subtotal, o.currency),
    money(sums.shipping, o.currency),
    money(sums.discount, o.currency),
    money(sums.total, o.currency),
    money(sums.paid, o.currency),
    text(o.currency),
    text(WORDS[o.paymentMethod] || o.paymentMethod),
    text(o.notes),
    at
  ]]);
}

function options(item) {
  const chosen = Object.values(item.variantOptions || {}).filter(String);
  return chosen.length ? ' (' + chosen.join(' / ') + ')' : '';
}

function money(minor, currency) {
  const digits = currency in DIGITS ? DIGITS[currency] : 2;
  return minor == null ? '' : minor / Math.pow(10, digits);
}

function text(value) {
  return value == null || value === '' ? '' : "'" + value;
}
`;
}
