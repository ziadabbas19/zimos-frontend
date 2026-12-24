import { describe, expect, it, vi } from "vitest";
import { ALL_HELP_QUESTIONS } from "./helpTopics";
import { ALL_HELP_REPLIES, matchReplies } from "./helpReplies";

const best = (typed: string, locale: "en" | "ar" = "ar") => matchReplies(typed, locale)[0]?.reply.id;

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
    ["السلام عليكم", "hello"],
    ["ازيك يكبير", "hello"],
    ["شكرا يا باشا", "thanks"],
    ["انت مين", "who"],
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
  ])("understands «%s» in Egyptian Arabic", (typed, id) => {
    expect(best(typed)).toBe(id);
  });

  it("understands English and a slip of the hand", () => {
    expect(best("hello", "en")).toBe("hello");
    expect(best("how is delivery rate calculated", "en")).toBe("delivery-rate");
    expect(best("الاوردر مش ظاهرر")).toBe("orders-missing");
  });

  it("knows where Claude and ChatGPT are connected while MCP is on", async () => {
    vi.resetModules();
    vi.doMock("@/lib/features", async (original) => ({ ...(await original<typeof import("@/lib/features")>()), MCP_ENABLED: true }));
    const { matchReplies: withMcp } = await import("./helpReplies");
    expect(withMcp("عايز اربط شات جي بي تي بالمتجر", "ar")[0].reply.id).toBe("ai-assistant");
    expect(withMcp("connect claude to my store", "en")[0].reply.id).toBe("ai-assistant");
    vi.doUnmock("@/lib/features");
  });

  it("answers nothing for words that say nothing", () => {
    expect(matchReplies("ازاي ده", "ar")).toEqual([]);
  });
});
