import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ALL_HELP_QUESTIONS, HELP_QUESTIONS, HELP_TOPICS, foldText, questionsForPage } from "./helpTopics";
import { matchHelp } from "./helpMatch";

const guide = (typed: string) => matchHelp(typed).flatMap((match) => (match.kind === "guide" ? [match.question.id] : []))[0];

const root = resolve(__dirname, "../../..");
// Every route the dashboard has, to hold "Open the page" to a real one (not "*", the page for no page).
const routes = [...readFileSync(resolve(root, "src/App.tsx"), "utf8").matchAll(/path="([^"*]+)"/g)].map(
  (m) => new RegExp("^" + m[1].replace(/\/:[^/]+\?$/, "(/[^/]+)?").replace(/:[^/]+/g, "[^/]+") + "$")
);
const isRoute = (path: string) => routes.some((route) => route.test(path));

describe("the help assistant's answers", () => {
  it("each has a topic, its steps in both languages, a page that exists, and its picture in both languages", () => {
    const ids = new Set<string>();
    for (const q of ALL_HELP_QUESTIONS) {
      expect(ids.has(q.id), q.id).toBe(false);
      ids.add(q.id);
      expect(HELP_TOPICS.some((topic) => topic.id === q.topic), q.id).toBe(true);
      expect(q.steps.en.length, q.id).toBeGreaterThan(0);
      expect(q.steps.ar.length, q.id).toBe(q.steps.en.length);
      expect(isRoute(q.to.split("?")[0]), q.id).toBe(true);
      for (const locale of ["en", "ar"]) expect(existsSync(resolve(root, `public/help/${locale}/${q.shot}.webp`)), `${locale}/${q.shot}`).toBe(true);
    }
  });

  it("offers none whose page is switched off", () => {
    // The tests run with every switch off: the pages behind one are not offered.
    for (const id of ["pos", "blog", "loyalty", "gift-cards", "size-charts", "product-questions", "visitors"]) {
      expect(ALL_HELP_QUESTIONS.some((q) => q.id === id), id).toBe(true);
      expect(HELP_QUESTIONS.some((q) => q.id === id), id).toBe(false);
    }
  });

  it("every topic has questions", () => {
    for (const topic of HELP_TOPICS) expect(HELP_QUESTIONS.some((q) => q.topic === topic.id), topic.id).toBe(true);
  });
});

describe("matching a typed question", () => {
  it("understands a slip of the hand, another word for the thing, and joined letters", () => {
    expect(guide("ازاي اعمل كود خضم")).toBe("discount");
    expect(guide("عايز اعمل كوبون تخفيض")).toBe("discount");
    expect(guide("سعر التوصيل للمحافظات")).toBe("shipping");
  });

  it("reads Arabic however it is spelt", () => {
    expect(foldText("إزاي أضيف منتَج؟")).toBe("ازاي اضيف منتج");
    expect(foldText("الخطة")).toBe(foldText("الخطه"));
  });

  it("finds the question, in Egyptian Arabic, standard Arabic or English", () => {
    expect(guide("ازاي اضيف منتج")).toBe("add-product");
    expect(guide("عايز اعمل كود خصم")).toBe("discount");
    expect(guide("سعر الشحن للمحافظات")).toBe("shipping");
    expect(guide("اغير اللوجو")).toBe("logo");
    expect(guide("how do I invite my team")).toBe("members");
    expect(guide("where are my invoices")).toBe("plan");
    expect(guide("عايز اربط بيكسل فيسبوك")).toBe("pixels");
    expect(guide("اوقف الاوردرات الوهمية")).toBe("fraud");
    expect(guide("اخلي الشكل دارك")).toBe("appearance");
    expect(guide("فلوس شركة الشحن")).toBe("settlements");
    expect(guide("how do I see my real profit")).toBe("profit");
  });

  it("finds nothing in words that say nothing", () => {
    expect(matchHelp("ازاي")).toEqual([]);
    expect(matchHelp("qwerty zzz")).toEqual([]);
  });
});

describe("the questions offered first", () => {
  it("are about the page the merchant is on, and none on the home page", () => {
    expect(questionsForPage("/shipping").map((q) => q.id)).toEqual(["shipping"]);
    expect(questionsForPage("/website").map((q) => q.id)).toContain("publish");
    expect(questionsForPage("/catalog/123").map((q) => q.id)).toContain("variants");
    expect(questionsForPage("/")).toEqual([]);
  });
});
