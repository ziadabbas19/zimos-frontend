import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { wholePageScript } from "./whole-page-script";

/** The script as <head> runs it, on an address with this hash. */
function run(hash: string) {
  const listeners: ((event: Event) => void)[] = [];
  new Function("document", "location", "addEventListener", wholePageScript)(document, { hash }, (_: string, fn: (event: Event) => void) => listeners.push(fn));
  return (selector: string) => listeners.forEach((fn) => fn({ target: document.querySelector(selector) } as unknown as Event));
}
const whole = () => document.documentElement.hasAttribute("data-whole");

beforeEach(() => {
  document.body.innerHTML = '<a href="/ar#pricing"><b>x</b></a><button>y</button>';
});
afterEach(() => {
  document.documentElement.removeAttribute("data-whole");
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

it("lays the whole page out from the start for an address that names a section, and only then", () => {
  run("");
  expect(whole()).toBe(false);
  run("#pricing");
  expect(whole()).toBe(true);
});

it("lays it out for a press on a link to a section, and for no other press", () => {
  const press = run("");
  press("button");
  expect(whole()).toBe(false);
  press("a b");
  expect(whole()).toBe(true);
});
