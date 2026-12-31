import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { EARLY_TAPS_SCRIPT, EarlyTapsReady } from "./earlyTaps";

/** The page as the browser has it before its JavaScript: the script has run, nothing answers yet. */
function page(html: string) {
  document.body.innerHTML = html;
  new Function(EARLY_TAPS_SCRIPT)();
}

afterEach(() => {
  delete window.__zimosTaps;
  delete (HTMLElement.prototype as Partial<HTMLElement>).animate;
  document.body.innerHTML = "";
});

describe("a press before the page is ready", () => {
  it("is held, shown as busy, and given back once, to the last button pressed", () => {
    const cancel = vi.fn();
    const animate = vi.fn(() => ({ cancel }));
    Object.assign(HTMLElement.prototype, { animate });
    page(`<button id="a">Add</button><button id="b">Order now</button>`);
    const pressed = vi.fn();
    document.addEventListener("click", (e) => pressed((e.target as HTMLElement).id));
    document.getElementById("a")?.click();
    document.getElementById("b")?.click();
    expect(pressed).not.toHaveBeenCalled();
    // One at a time: the first is let go as the second is held.
    expect(animate.mock.contexts.map((button) => (button as HTMLElement).id)).toEqual(["a", "b"]);
    expect(cancel).toHaveBeenCalledTimes(1);

    render(<EarlyTapsReady />);
    expect(pressed.mock.calls).toEqual([["b"]]);
    expect(cancel).toHaveBeenCalledTimes(2);
    // From now on a press is the page's own.
    document.getElementById("a")?.click();
    expect(pressed.mock.calls).toEqual([["b"], ["a"]]);
  });

  it("leaves the page as the server drew it, so React takes it over without a mismatch", async () => {
    const Page = () => <button type="button">Add</button>;
    page(`<div id="root">${renderToString(<Page />)}</div>`);
    document.querySelector("button")?.click();
    const complained = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(document.getElementById("root")!, <Page />);
    });
    expect(complained).not.toHaveBeenCalled();
    complained.mockRestore();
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
