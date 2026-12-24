import { describe, expect, it, vi } from "vitest";
import { ALL_HELP_QUESTIONS } from "./helpTopics";
import { matchHelp } from "./helpMatch";
import { ALL_HELP_REPLIES } from "./helpReplies";

const best = (typed: string) => matchHelp(typed).flatMap((match) => (match.kind === "reply" ? [match.reply.id] : []))[0];

describe("helpReplies", () => {
  it("has an answer in both languages for every entry, and names only guides and pages that exist", () => {
    const ids = new Set<string>();
    const guides = new Set(ALL_HELP_QUESTIONS.map((q) => q.id));
    for (const reply of ALL_HELP_REPLIES) {
      expect(ids.has(reply.id), reply.id).toBe(false);
      ids.add(reply.id);
      for (const locale of ["en", "ar"] as const) {
        expect(reply.question[locale].length, reply.id).toBeGreaterThan(2);
        expect(reply.answer[locale].length, reply.id).toBeGreaterThan(10);
      }
      if (reply.guide) expect(guides.has(reply.guide), reply.id).toBe(true);
      if (reply.to) expect(reply.to.startsWith("/"), reply.id).toBe(true);
    }
  });

  it.each([
    ["عايز اكلم حد من عندكم", "human"],
    ["يعني ايه للمتابعة", "follow-up"],
    ["الاوردر مكتوب عليه خطورة عالية ليه", "risk-flag"],
    ["نسبة التسليم بتتحسب ازاي", "delivery-rate"],
    ["المرتجع عندي كتير اعمل ايه", "low-delivery"],
    ["المبيعات قلت ليه", "low-sales"],
    ["ازاي اطبع البوليصة", "print-invoice"],
    ["عايز انزل الطلبات اكسيل", "export-orders"],
    ["المنتج مش ظاهر في المتجر", "product-hidden"],
    ["لينك المتجر فين", "store-link"],
    ["الفرق بين الاعدادات واعدادات الموقع", "settings-vs-site"],
    ["ازاي اربط بوسطة", "courier"],
    ["الفلوس عند المندوب فين", "cod"],
    ["انا جديد ابدأ منين", "start-here"],
    ["ازاي الغي اوردر", "cancel-order"],
    ["العميل طلب مرتين", "duplicate-order"],
    ["مش فاهمني", "not-understood"],
    ["رصيدي خلص هيحصل ايه", "balance-empty"],
    ["عايز ارقي الخطة", "change-plan"],
    ["ارجع فلوس العميل ازاي", "refund-payment"],
    ["ينفع اضيف اكتر من بيكسل", "several-pixels"],
    ["بوظت التصميم ارجع ازاي", "undo-edit"],
    ["ازود المبيعات ازاي", "sell-more"],
    ["اسعر المنتج ازاي", "price-it"],
    ["العميل بيقول غالي", "too-expensive"],
    ["عندي عميل زعلان", "angry-customer"],
    ["ابيع ايه", "what-to-sell"],
    ["بكام الاشتراك", "plan-price"],
    ["الغي الاشتراك", "cancel-plan"],
    ["ازاي احذف منتج", "delete-product"],
    ["كود الخصم مش شغال", "code-not-working"],
    ["مش شغال", "something-broken"],
    ["الفرق بين المتجر والفانل", "funnel-vs-store"],
    ["كاشير", "pos-off"],
  ])("understands «%s» in Egyptian Arabic", (typed, id) => {
    expect(best(typed)).toBe(id);
  });

  it("understands English and a slip of the hand", () => {
    expect(best("how is delivery rate calculated")).toBe("delivery-rate");
    expect(best("الاوردر مش ظاهرر")).toBe("orders-missing");
  });

  it("knows where Claude and ChatGPT are connected while MCP is on", async () => {
    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MCP_ENABLED: true }));
    const { matchHelp: withMcp } = await import("./helpMatch");
    expect(withMcp("عايز اربط شات جي بي تي بالمتجر")[0]).toMatchObject({ kind: "reply", reply: { id: "ai-assistant" } });
    expect(withMcp("connect claude to my store")[0]).toMatchObject({ kind: "reply", reply: { id: "ai-assistant" } });
    vi.doUnmock("@/lib/features");
  });

  it("answers nothing for words that say nothing", () => {
    expect(matchHelp("ازاي ده")).toEqual([]);
  });
});
