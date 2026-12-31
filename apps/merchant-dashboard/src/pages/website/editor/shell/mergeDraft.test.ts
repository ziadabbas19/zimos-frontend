import { describe, expect, it } from "vitest";
import { mergeDraft } from "./mergeDraft";

const text = (id: string, words: string, more: Record<string, unknown> = {}) => ({ id, type: "text", props: { text: words, ...more } });

describe("mergeDraft", () => {
  it("takes what the server holds when nothing was typed meanwhile, whatever the order of its keys", () => {
    const base = { version: 1, sections: [text("a", "one")] };
    const theirs = { sections: [{ props: { text: "one" }, type: "text", id: "a" }], version: 1 };
    expect(mergeDraft(base, base, theirs)).toEqual({ value: theirs, clash: false });
    expect(mergeDraft(base, base, theirs).value).toBe(theirs);
  });

  it("keeps the words typed here and the date the publish gave the same countdown", () => {
    const base = [text("a", "one"), text("c", "ends", { endsInHours: 5 })];
    const mine = [text("a", "one two"), text("c", "ends soon", { endsInHours: 5 })];
    const theirs = [text("a", "one"), text("c", "ends", { endsInHours: 5, endsAt: "2026-12-31T00:00:00.000Z" })];
    expect(mergeDraft(base, mine, theirs)).toEqual({
      value: [text("a", "one two"), text("c", "ends soon", { endsInHours: 5, endsAt: "2026-12-31T00:00:00.000Z" })],
      clash: false,
    });
  });

  it("adds, removes and moves items from both sides", () => {
    const [a, b, c, d, e] = ["a", "b", "c", "d", "e"].map((id) => text(id, id));
    expect(mergeDraft([a, b, c], [a, d, b, c], [a, b, e]).value).toEqual([a, d, b, e]);
    expect(mergeDraft([a, b, c], [c, a, b], [a, b, c, e]).value).toEqual([c, e, a, b]);
    expect(mergeDraft([a, b], [b], [a, b]).value).toEqual([b]);
  });

  it("keeps mine and says so when both changed the same words, or one removed what the other edited", () => {
    const [a, b] = [text("a", "one"), text("b", "two")];
    expect(mergeDraft([a, b], [text("a", "mine"), b], [text("a", "theirs"), b])).toEqual({ value: [text("a", "mine"), b], clash: true });
    expect(mergeDraft([a, b], [text("a", "mine"), b], [b])).toEqual({ value: [text("a", "mine"), b], clash: true });
    expect(mergeDraft([a, b], [b], [text("a", "theirs"), b])).toEqual({ value: [b], clash: true });
  });
});
