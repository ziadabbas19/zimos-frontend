import { describe, expect, it } from "vitest";
import { SEARCH_INDEX } from "@/lib/search/siteIndex";
import { writtenAnswer } from "./helpAnswers";
import { matchPlaces } from "./helpPlaces";
import { HELP_REPLIES } from "./helpReplies";
import { HELP_QUESTIONS } from "./helpTopics";

const ask = (typed: string, locale: "en" | "ar" = "ar") => writtenAnswer(typed, locale, "Open the page", { role: "owner", permissions: ["*"] });

describe("writtenAnswer", () => {
  it("answers each of its own questions with its own answer, in both languages", () => {
    for (const reply of HELP_REPLIES) {
      for (const locale of ["en", "ar"] as const) {
        const said = ask(reply.question[locale], locale);
        expect(said.kind, reply.id).toBe("reply");
        if (said.kind === "reply") expect(said.answer.text, reply.id).toContain(reply.answer[locale]);
      }
    }
  });

  it("knows something about every guide's own question", () => {
    for (const question of HELP_QUESTIONS) for (const locale of ["en", "ar"] as const) expect(ask(question.question[locale], locale).kind, question.id).not.toBe("unknown");
  });

  it("finds every place of the dashboard by its name", () => {
    for (const entry of SEARCH_INDEX) {
      for (const locale of ["en", "ar"] as const) {
        const said = ask(entry.title[locale], locale);
        expect(said.kind, `${entry.id} ${entry.title[locale]}`).not.toBe("unknown");
      }
    }
  });

  it("takes the merchant to a page asked for by name", () => {
    const said = ask("افتحلي مكتبة الصور");
    expect(said).toMatchObject({ kind: "reply", answer: { links: [{ to: "/media" }] } });
    expect(ask("وديني على مكتبة الميديا والصور")).toMatchObject({ kind: "reply", answer: { links: [{ to: "/media" }] } });
    expect(ask("open the media library", "en")).toMatchObject({ kind: "reply", answer: { links: [{ to: "/media" }] } });
  });

  it("names no place the member's role does not open", () => {
    expect(matchPlaces("payments", "owner", ["*"]).length).toBeGreaterThan(0);
    expect(matchPlaces("payments", "order_operator", ["orders.view"]).every((hit) => !hit.entry.to.startsWith("/payments"))).toBe(true);
  });

  it("says it does not know rather than guess", () => {
    expect(ask("qwerty zzz", "en").kind).toBe("unknown");
    expect(ask("كشري بالدقة").kind).toBe("unknown");
  });
});
