import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { EARLY_TAPS_SCRIPT, EarlyTapsReady } from "./earlyTaps";

/** The page as the browser has it before its JavaScript: the script has run, nothing answers yet. */
function page(html: string) {
  document.body.innerHTML = html;
  new Function(EARLY_TAPS_SCRIPT)();
}

afterEach(() => {
  delete window.__zimosTaps;
  document.body.innerHTML = "";
});

describe("a press before the page is ready", () => {
  it("is held, shown as busy, and given back once, to the last button pressed", () => {
    page(`<button id="a">Add</button><button id="b">Order now</button>`);
    const pressed = vi.fn();
    document.addEventListener("click", (e) => pressed((e.target as HTMLElement).id));
    document.getElementById("a")?.click();
    document.getElementById("b")?.click();
    expect(pressed).not.toHaveBeenCalled();
    expect(document.getElementById("a")?.getAttribute("aria-busy")).toBeNull();
    expect(document.getElementById("b")?.getAttribute("aria-busy")).toBe("true");

    render(<EarlyTapsReady />);
    expect(pressed.mock.calls).toEqual([["b"]]);
    expect(document.getElementById("b")?.getAttribute("aria-busy")).toBeNull();
    // From now on a press is the page's own.
    document.getElementById("a")?.click();
    expect(pressed.mock.calls).toEqual([["b"], ["a"]]);
  });

  it("never lets an order form send itself as a reload", () => {
    page(`<form action="/x"><input name="phone" value="0100"><button>Confirm</button></form>`);
    const submitted = vi.fn((e: Event) => e.preventDefault());
    document.querySelector("form")?.addEventListener("submit", submitted);
    document.querySelector("button")?.click();
    expect(submitted).not.toHaveBeenCalled();
  });

  it("leaves links and switched-off buttons alone", () => {
    page(`<a href="#x" id="l"><span id="s">Shop</span></a><button id="off" disabled>Sold out</button>`);
    const seen = vi.fn();
    document.addEventListener("click", (e) => seen(e.defaultPrevented));
    document.getElementById("s")?.click();
    expect(seen.mock.calls).toEqual([[false]]);
  });
});
