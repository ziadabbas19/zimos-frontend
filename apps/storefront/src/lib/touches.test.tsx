import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const NAME = "حملة العودة إلى المدارس لملابس الأطفال من عمر سنتين ".repeat(4);
const FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

/** A page load of its own: each arrival is looked at once. */
async function arrive(search: string) {
  vi.resetModules();
  window.history.replaceState(null, "", `/${search}`);
  return (await import("./touches")).currentTouches();
}
const cookie = () => document.cookie.split("; ").find((c) => c.startsWith("zimos_touch="));
const forget = () => {
  document.cookie = "zimos_touch=; Max-Age=0; Path=/";
};

beforeEach(forget);
afterEach(() => {
  forget();
  window.history.replaceState(null, "", "/");
});

describe("where the visit came from", () => {
  it("fits in the cookie with long Arabic names in every field, first and last", async () => {
    const link = (n: number) => `?${FIELDS.map((f) => `${f}=${encodeURIComponent(n + NAME)}`).join("&")}&fbclid=${"x".repeat(150)}${n}`;
    await arrive(link(1));
    await arrive(link(2));
    const kept = cookie()!;
    expect(kept.length).toBeLessThan(4000);
    const touches = await arrive("");
    expect(touches?.first?.campaign).toMatch(/^1حملة العودة/);
    expect(touches?.last?.campaign).toMatch(/^2حملة العودة/);
    // A click id is whole or of no use.
    expect(touches?.last?.fbclid).toHaveLength(151);
  });

  it("keeps names that fit as they are", async () => {
    await arrive("?utm_source=facebook&utm_campaign=" + encodeURIComponent("عروض الصيف"));
    expect((await arrive(""))?.last).toMatchObject({ source: "facebook", campaign: "عروض الصيف", landingPage: expect.any(String) });
  });
});
