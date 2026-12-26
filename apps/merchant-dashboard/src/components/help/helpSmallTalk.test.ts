import { describe, expect, it, vi } from "vitest";
import { ALL_SMALL_TALK, hearSmallTalk } from "./helpSmallTalk";

const hear = (typed: string, locale: "en" | "ar" = "ar", turn = 0) => hearSmallTalk(typed, locale, "", turn);

describe("helpSmallTalk", () => {
  it.each([
    ["مساء الخير", "evening"],
    ["مساء الخيرر يا كبير", "evening"],
    ["صباح الفل", "morning"],
    ["السلام عليكم", "salam"],
    ["هاااي", "hello"],
    ["ازيك يكبير", "how-are-you"],
    ["عامل اي", "how-are-you"],
    ["عامل ايه يا باشا", "how-are-you"],
    ["الحمد لله تمام", "fine"],
    ["شكرااا يا باشا", "thanks"],
    ["تسلم ايدك", "thanks"],
    ["انت جامد", "praise"],
    ["هههههه", "laugh"],
    ["😂😂", "laugh"],
    ["❤️", "praise"],
    ["👍", "ok"],
    ["قولي نكتة", "joke"],
    ["انا تعبان", "tired"],
    ["انت مين", "who"],
    ["انت بوت؟", "robot"],
    ["بتعرف تعمل ايه", "can-do"],
    ["كل سنة وانت طيب", "holiday"],
    ["تصبح على خير", "good-night"],
    ["ezayak", "how-are-you"],
  ])("answers «%s»", (typed, id) => {
    const heard = hear(typed);
    expect(heard.ids).toContain(id);
    expect(heard.question).toBe("");
    expect(heard.text).toBeTruthy();
  });

  it("answers English in English, and an Arabic greeting in Arabic whatever the dashboard is shown in", () => {
    expect(hear("good evening", "en").text).toMatch(/Good evening/);
    expect(hear("how are you?", "en").text).toMatch(/thanks for asking/);
    expect(hear("مساء الخير", "en").text).toMatch(/مساء النور/);
  });

  it("answers several at once, each in its turn", () => {
    expect(hear("مساء الخير ازيك عامل ايه").text).toMatch(/^مساء النور 🌙\n.*زي الفل/);
  });

  it("takes a greeting off a question and leaves the question", () => {
    const heard = hear("مساء الخير يا كبير، ازاي اضيف منتج");
    expect(heard.text).toBe("مساء النور 🌙");
    expect(heard.question).toBe("ازاي اضيف منتج");
    expect(hear("عايز اعمل كود خصم شكرا").question).toBe("عايز اعمل كود خصم");
  });

  it("leaves a question alone when it only starts like conversation", () => {
    for (const typed of ["تمام الطلب وصل فين", "حلو الشكل ده اغيره ازاي", "good product photos", "لا يظهر المنتج"]) {
      expect(hear(typed)).toMatchObject({ text: null, question: typed });
    }
  });

  it("calls the member by name, and does not say the same thing twice in a row", () => {
    expect(hearSmallTalk("مساء الخير", "ar", "منى", 0).text).toMatch(/مساء النور يا منى/);
    expect(hear("شكرا", "ar", 0).text).not.toBe(hear("شكرا", "ar", 1).text);
  });

  it("has every answer in both languages, with no name left unfilled", () => {
    for (const talk of ALL_SMALL_TALK) {
      for (const locale of ["en", "ar"] as const) {
        talk.answers.forEach((_, turn) => {
          const text = hearSmallTalk(talk.said.split("|")[0], locale, "", turn).text;
          expect(text, talk.id).toBeTruthy();
          expect(text, talk.id).not.toContain("{");
        });
      }
    }
  });

  it("offers the game to who is bored or asks to play, only while it is on", async () => {
    expect(hear("زهقان").ids).toEqual(["tired"]);
    expect(hear("العب").ids).toEqual([]);
    vi.resetModules();
    vi.stubEnv("VITE_HELP_GAME_ENABLED", "true");
    const { hearSmallTalk: withGame } = await import("./helpSmallTalk");
    vi.unstubAllEnvs();
    for (const typed of ["زهقان", "عايز العب يكبير", "رشحلي لعبة", "العب لعبة سريعة", "let's play", "Play a quick game"]) expect(withGame(typed, "ar", "", 0).ids, typed).toEqual(["game"]);
    expect(withGame("انا تعبان", "ar", "", 0).ids).toEqual(["tired"]);
    // A shop of toys asks about its products, not for a game.
    expect(withGame("ازاي اضيف لعبة اطفال", "ar", "", 0).question).not.toBe("");
  });
});
