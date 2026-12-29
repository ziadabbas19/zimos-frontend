import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getHome } from "@/content/home";
import { FAQ_WORDS, HELPER_TOPICS, HELPER_WORDS, TOPIC_WORDS } from "@/content/helper";
import { getDictionary } from "@/i18n/dictionaries";
import { I18nProvider } from "@/i18n/provider";
import { matchAnswer, smallTalk } from "@/lib/helper-match";
import { Helper } from "./helper";

let pathname = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

afterEach(() => {
  cleanup();
  pathname = "/en";
});

const answersOf = (locale: "ar" | "en") => [...HELPER_TOPICS[locale], ...getHome(locale).faq.items];
const find = (locale: "ar" | "en", typed: string) => {
  const answers = answersOf(locale);
  const at = matchAnswer(typed, answers.map((a, i) => `${a.question} ${[...TOPIC_WORDS, ...FAQ_WORDS][i]}`));
  return at < 0 ? null : at;
};
const FAQ = HELPER_TOPICS.en.length;

describe("the answer a typed question means", () => {
  it("has its other words for every answer, in the same order", () => {
    for (const locale of ["ar", "en"] as const) {
      expect(HELPER_TOPICS[locale]).toHaveLength(TOPIC_WORDS.length);
      expect(getHome(locale).faq.items).toHaveLength(FAQ_WORDS.length);
      answersOf(locale).forEach((a, i) => expect(find(locale, a.question), a.question).toBe(i));
    }
  });

  it.each([
    ["عايز اعمل متجر", 0],
    ["بكام الاشتراك", 1],
    ["الاسعار كام؟", 1],
    ["عندكم ثيمات ايه", 2],
    ["اركب البيكسل ازاي", 3],
    ["ينفع اجرب ببلاش؟", FAQ + 1],
    ["الشحن بيتعمل ازاي", FAQ + 4],
    ["عندي دومين", FAQ + 5],
    ["انا على شوبيفاي وعايز انقل", FAQ + 7],
    ["ينفع اربط شات جي بي تي", FAQ + 11],
    ["عايز اكلم الدعم", FAQ + 12],
  ])("in Egyptian: %s", (typed, at) => expect(find("ar", typed)).toBe(at));

  it.each([
    ["how much is it", 1],
    ["pricing", 1],
    ["can I get a refund?", FAQ + 10],
    ["what is the weather today", null],
    ["؟؟", null],
  ])("in English, or none: %s", (typed, at) => expect(find("en", typed)).toBe(at));

  it("tells a greeting and a thank you from a question", () => {
    expect(smallTalk("السلام عليكم")).toBe("hello");
    expect(smallTalk("شكراً")).toBe("thanks");
    expect(smallTalk("hello, how do I connect my own domain")).toBeNull();
  });
});

describe("the assistant in the corner", () => {
  const show = () =>
    render(
      <I18nProvider value={{ locale: "en", dir: "ltr", dict: { nav: getDictionary("en").nav } }}>
        <Helper />
      </I18nProvider>
    );
  const words = HELPER_WORDS.en;
  const openIt = async () => {
    fireEvent.click(screen.getByRole("button", { name: words.open }));
    return screen.findByRole("dialog", { name: words.title });
  };

  it("opens on a press, answers a question picked, and closes on Esc with the focus back", async () => {
    show();
    expect(screen.queryByRole("dialog")).toBeNull();
    const dialog = await openIt();
    fireEvent.click(screen.getByRole("button", { name: "How much does it cost?" }));
    expect(screen.getByRole("log").textContent).toContain(HELPER_TOPICS.en[1].answer);
    expect(screen.getByRole("link", { name: "Pricing" }).getAttribute("href")).toBe("/en/pricing");
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: words.open }));
  });

  it("points at the contact page when it has no answer", async () => {
    show();
    await openIt();
    const line = screen.getByRole("textbox", { name: words.placeholder });
    fireEvent.change(line, { target: { value: "what is the weather today" } });
    fireEvent.submit(line.closest("form")!);
    expect(screen.getByText(words.none)).toBeTruthy();
    expect(screen.getByRole("link", { name: words.contact }).getAttribute("href")).toBe("/en/contact");
  });

  it("is not on the hidden sign-up page", () => {
    pathname = "/en/signed-up";
    const { container } = show();
    expect(container.innerHTML).toBe("");
  });
});
