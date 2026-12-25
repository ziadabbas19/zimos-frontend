import { describe, expect, it } from "vitest";
import { SHEET_STRINGS, isWebAppUrl, newSheetToken, sheetScript } from "./googleSheetsScript";

type Row = unknown[];

/** The little of Apps Script the script touches: one page of rows, as Google keeps them (a leading apostrophe is not part of the text). */
function google() {
  const pages = new Map<string, { rows: Row[] }>();
  const sheetOf = (page: { rows: Row[] }) => ({
    getLastRow: () => page.rows.length,
    setFrozenRows: () => undefined,
    setRightToLeft: () => undefined,
    hideColumns: () => undefined,
    getRange: (row: number, column: number) => ({
      setValues([values]: Row[]) {
        page.rows[row - 1] = values.map((value) => (typeof value === "string" ? value.replace(/^'/, "") : value));
        return { setFontWeight: () => undefined };
      },
      getValue: () => page.rows[row - 1]?.[column - 1],
      createTextFinder: (text: string) => ({
        matchEntireCell: () => ({
          findNext() {
            const at = page.rows.findIndex((cells) => cells[0] === text);
            return at < 0 ? null : { getRow: () => at + 1 };
          },
        }),
      }),
    }),
  });
  const book = {
    getSheetByName: (name: string) => (pages.has(name) ? sheetOf(pages.get(name)!) : null),
    insertSheet(name: string) {
      pages.set(name, { rows: [] });
      return sheetOf(pages.get(name)!);
    },
  };
  return { pages, book };
}

function run(token = "t".repeat(48)) {
  const { pages, book } = google();
  const doPost = new Function(
    "SpreadsheetApp",
    "LockService",
    "ContentService",
    `${sheetScript(token, SHEET_STRINGS.en, false)}\nreturn doPost;`
  )({ getActiveSpreadsheet: () => book }, { getScriptLock: () => ({ waitLock: () => undefined, releaseLock: () => undefined }) }, { createTextOutput: (text: string) => text });
  const post = (event: object, given = token) => doPost({ parameter: { token: given }, postData: { contents: JSON.stringify(event) } });
  return { post, rows: () => pages.get("Zimos orders")?.rows ?? [] };
}

const order = (more: object = {}) => ({
  id: "o-1",
  orderNumber: "1001",
  stage: "pending_confirmation",
  paymentMethod: "cod",
  currency: "EGP",
  amounts: { subtotal: 50000, discount: 0, shipping: 6000, total: 56000, paid: 0 },
  contact: { fullName: '=HYPERLINK("x")', phone: "01012345678" },
  shippingAddress: { province: "القاهرة (Cairo)", city: "Nasr City", addressLine: "12 St" },
  notes: null,
  items: [{ name: "Shirt", quantity: 2, variantOptions: { Size: "M", Color: "Red" } }],
  createdAt: "2026-12-25T10:00:00.000Z",
  ...more,
});
const event = (type: string, at: string, data: object) => ({ id: `e-${at}`, type, createdAt: at, data });

describe("the Google Sheets script", () => {
  it("makes the page with its headings from the test event alone", () => {
    const sheet = run();
    expect(sheet.post(event("webhook.test", "2026-12-25T09:00:00Z", { message: "hi" }))).toBe("ok");
    expect(sheet.rows()).toHaveLength(1);
    expect(sheet.rows()[0]).toContain("Status");
  });

  it("writes one row an order, and a change of status writes over it", () => {
    const sheet = run();
    sheet.post(event("order.created", "2026-12-25T10:00:01Z", { order: order() }));
    sheet.post(event("order.status_changed", "2026-12-25T11:00:00Z", { order: order({ stage: "delivered" }) }));
    sheet.post(event("order.created", "2026-12-25T11:30:00Z", { order: order({ id: "o-2", orderNumber: "1002" }) }));
    expect(sheet.rows()).toHaveLength(3);
    const row = sheet.rows()[1];
    expect(row).toEqual(expect.arrayContaining(["1001", "Delivered", "01012345678", "2 × Shirt (M / Red)", 560, "Cash on delivery"]));
  });

  it("writes the amounts of a currency without hundredths as they are", () => {
    const sheet = run();
    sheet.post(event("order.created", "2026-12-25T10:00:01Z", { order: order({ currency: "KWD", amounts: { subtotal: 12500, discount: 0, shipping: 1000, total: 13500, paid: 0 } }) }));
    sheet.post(event("order.created", "2026-12-25T10:00:02Z", { order: order({ id: "o-2", currency: "JPY", amounts: { subtotal: 4000, discount: 0, shipping: 500, total: 4500, paid: 0 } }) }));
    expect(sheet.rows()[1]).toEqual(expect.arrayContaining([12.5, 1, 13.5, "KWD"]));
    expect(sheet.rows()[2]).toEqual(expect.arrayContaining([4000, 500, 4500, "JPY"]));
  });

  it("leaves a newer row alone when an older event comes late, and takes the same one twice", () => {
    const sheet = run();
    const late = event("order.created", "2026-12-25T10:00:01Z", { order: order() });
    sheet.post(event("order.status_changed", "2026-12-25T11:00:00Z", { order: order({ stage: "shipped" }) }));
    sheet.post(late);
    sheet.post(late);
    expect(sheet.rows()).toHaveLength(2);
    expect(sheet.rows()[1][3]).toBe("Shipped");
  });

  it("writes what the shopper typed as text, never as a formula or a number", () => {
    const written = sheetScript("t", SHEET_STRINGS.en, false);
    expect(written).toContain(`"'" + value`);
    const sheet = run();
    sheet.post(event("order.created", "2026-12-25T10:00:01Z", { order: order() }));
    expect(sheet.rows()[1]).toContain('=HYPERLINK("x")');
  });

  it("refuses a post without its token", () => {
    const sheet = run();
    expect(() => sheet.post(event("order.created", "2026-12-25T10:00:01Z", { order: order() }), "other")).toThrow("Wrong token");
    expect(sheet.rows()).toHaveLength(0);
  });

  it("makes a new token each time, long enough to be a secret", () => {
    expect(newSheetToken()).toMatch(/^[0-9a-f]{48}$/);
    expect(newSheetToken()).not.toBe(newSheetToken());
  });
});

describe("a web app's address", () => {
  it.each([
    ["https://script.google.com/macros/s/AKfy-cb_1/exec", true],
    [" https://script.google.com/a/macros/shop.com/s/AKfy/exec ", true],
    ["https://script.google.com/macros/s/AKfy/dev", false],
    ["https://docs.google.com/spreadsheets/d/1/edit", false],
    ["https://script.google.com.evil.co/macros/s/A/exec", false],
  ])("%s: %s", (url, good) => expect(isWebAppUrl(url)).toBe(good));
});
