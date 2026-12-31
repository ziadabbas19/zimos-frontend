import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { previewReportScript } from "./previewReport";

// The script a preview runs to tell the dashboard its first screen is there, and to hand it over as plain HTML.

const DASHBOARD = "https://app.example.test";
const told = vi.fn();
const run = (still: boolean) => window.eval(previewReportScript({ origin: DASHBOARD, still }));
const tops: Record<string, number> = { hero: 0, far: 5000 };

beforeEach(() => {
  vi.useFakeTimers();
  told.mockReset();
  vi.stubGlobal("scrollTo", vi.fn());
  Object.defineProperty(window, "parent", { value: { postMessage: told }, configurable: true });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
    const top = tops[this.id] ?? 0;
    return { top, bottom: top + 100, width: 100, height: 100 } as DOMRect;
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Object.defineProperty(window, "parent", { value: window, configurable: true });
  document.body.innerHTML = "";
});

const messages = () => told.mock.calls.map(([message]) => message as { type: string; html?: string });

describe("what a preview tells the dashboard", () => {
  it("says it is painted once the pictures in view are, without waiting for the ones below", async () => {
    document.body.innerHTML = '<img id="hero" src="/a.png"><img id="far" src="/b.png">';
    const [hero] = document.images;
    for (const image of document.images) Object.defineProperty(image, "complete", { value: false });
    run(false);
    expect(messages()).toEqual([]);
    hero.dispatchEvent(new Event("load"));
    await vi.advanceTimersByTimeAsync(0);
    expect(told.mock.calls).toEqual([[{ type: "zimos:painted" }, DASHBOARD]]);
  });

  it("does not wait for a picture that never comes", async () => {
    document.body.innerHTML = '<img id="hero" src="/a.png">';
    Object.defineProperty(document.images[0], "complete", { value: false });
    run(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(messages()).toEqual([{ type: "zimos:painted" }]);
  });

  it("hands over its first screen with no scripts and nothing from far below", async () => {
    document.body.innerHTML = '<section id="hero">Your home</section><script>var secret = 1</script><noscript>Turn it on</noscript><section id="far">Reviews</section>';
    run(true);
    await vi.advanceTimersByTimeAsync(1000);
    const html = messages().find((m) => m.type === "zimos:still")?.html ?? "";
    expect(html).toContain("Your home");
    expect(html).toContain(`<base href="${window.location.origin}/">`);
    expect(html).not.toMatch(/<script|<noscript|Reviews/);
    expect(html).toContain("animation-duration:0s!important");
    // The page itself is as it was.
    expect(document.body.textContent).toContain("Reviews");
  });

  it("is no script at all where nobody asked, and an address can't close it", () => {
    expect(previewReportScript(null)).toBe("");
    expect(previewReportScript({ origin: "https://x</script>", still: false })).not.toContain("</script>");
  });
});
