import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SETTLE_MS, useSettledText } from "./useSettledText";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("useSettledText", () => {
  it("gives the typed text once the typing rests, not letter by letter", () => {
    const { result, rerender } = renderHook(({ typed }) => useSettledText(typed), { initialProps: { typed: "" } });
    rerender({ typed: "z" });
    act(() => vi.advanceTimersByTime(SETTLE_MS - 100));
    rerender({ typed: "zi" });
    act(() => vi.advanceTimersByTime(SETTLE_MS - 100));
    rerender({ typed: "zim " });
    expect(result.current).toBe("");
    act(() => vi.advanceTimersByTime(SETTLE_MS));
    expect(result.current).toBe("zim");
  });

  it("does not move for a space typed after the word", () => {
    const { result, rerender } = renderHook(({ typed }) => useSettledText(typed), { initialProps: { typed: "zim" } });
    expect(result.current).toBe("zim");
    rerender({ typed: "zim  " });
    act(() => vi.advanceTimersByTime(SETTLE_MS));
    expect(result.current).toBe("zim");
  });

  it("is empty at once when the box is emptied", () => {
    const { result, rerender } = renderHook(({ typed }) => useSettledText(typed), { initialProps: { typed: "zim" } });
    rerender({ typed: "" });
    expect(result.current).toBe("");
  });
});
