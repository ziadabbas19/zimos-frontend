import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { XsBannerRow } from "./XsBannerRow";
import { XsQuotes } from "./XsQuotes";

/** xs_banners as one row: when it moves by itself, and when it never does. */

let show: (seen: boolean) => void = () => {};
let reduced = false;

beforeEach(() => {
  vi.useFakeTimers();
  reduced = false;
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("IntersectionObserver", class {
    constructor(tell: (entries: { isIntersecting: boolean }[]) => void) {
      show = (seen) => tell([{ isIntersecting: seen }]);
    }
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function row(autoplay: boolean) {
  const { container } = render(
    <XsBannerRow autoplay={autoplay}>
      <a href="/a">A</a>
      <a href="/b">B</a>
    </XsBannerRow>
  );
  const el = container.querySelector<HTMLElement>(".xs-banners__grid")!;
  Object.defineProperty(el, "scrollWidth", { value: 600 });
  Object.defineProperty(el, "clientWidth", { value: 300 });
  el.scrollBy = vi.fn() as never;
  el.scrollTo = vi.fn() as never;
  return el;
}
const wait = () => act(() => vi.advanceTimersByTime(4100));

describe("a row of pictures", () => {
  it("moves along only while it is on screen", () => {
    const el = row(true);
    wait();
    expect(el.scrollBy).not.toHaveBeenCalled();
    show(true);
    wait();
    expect(el.scrollBy).toHaveBeenCalledTimes(1);
    show(false);
    wait();
    expect(el.scrollBy).toHaveBeenCalledTimes(1);
  });

  it("starts again after the last picture", () => {
    const el = row(true);
    el.scrollLeft = -300; // right to left
    show(true);
    wait();
    expect(el.scrollTo).toHaveBeenCalledWith({ left: 0, behavior: "smooth" });
  });

  it("stops for good once the shopper takes hold of it", () => {
    const el = row(true);
    show(true);
    fireEvent.pointerDown(el);
    wait();
    expect(el.scrollBy).not.toHaveBeenCalled();
  });

  it("stays still when not asked, or under reduced motion", () => {
    show = () => {};
    const still = row(false);
    show(true);
    wait();
    expect(still.scrollBy).not.toHaveBeenCalled();
    cleanup();
    reduced = true;
    const calm = row(true);
    show(true);
    wait();
    expect(calm.scrollBy).not.toHaveBeenCalled();
  });
});

describe("the summary over the quotes", () => {
  const quotes = [{ quote: "Lovely", name: "Nadia" }] as never;
  const draw = (props: { text?: string; stars?: number | null }) => render(<XsQuotes look="24" heading="Reviews" quotes={quotes} prevLabel="Back" nextLabel="Next" {...props} />).container;

  it("is not there until the merchant writes it", () => {
    expect(draw({}).querySelector(".xs-quotes__summary")).toBeNull();
  });

  it("shows the line and the stars as far as the rating goes", () => {
    const box = draw({ text: "4.9 of 5, from 134 reviews", stars: 4.5 }).querySelector(".xs-quotes__summary")!;
    expect(box.textContent).toContain("4.9 of 5, from 134 reviews");
    expect(box.querySelector<HTMLElement>(".xs-quotes__stars")!.style.getPropertyValue("--xs-stars")).toBe("90%");
  });
});
