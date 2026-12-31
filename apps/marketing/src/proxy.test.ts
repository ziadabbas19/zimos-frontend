// @vitest-environment node
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

const ask = (path: string) => proxy(new NextRequest(`https://zimos.co${path}`));

describe("an address without a language", () => {
  it("leads to the Arabic page with its query, and the way is remembered", () => {
    const home = ask("/?utm_source=x");
    expect(home.headers.get("location")).toBe("https://zimos.co/ar?utm_source=x");
    expect(home.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
    expect(ask("/pricing").headers.get("location")).toBe("https://zimos.co/ar/pricing");
  });

  it("leaves a page and a file as they are, with their own cache", () => {
    for (const path of ["/ar", "/en/pricing", "/brand/zimos-icon-180.webp", "/robots.txt"]) {
      const answer = ask(path);
      expect(answer.headers.get("location")).toBeNull();
      expect(answer.headers.get("cache-control")).toBeNull();
    }
  });
});
