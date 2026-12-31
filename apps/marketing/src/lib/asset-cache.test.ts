import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PAGE_HEADERS, PUBLIC_ASSET_CACHE, PUBLIC_ASSET_DIRS, VERSIONED_ASSET_CACHE, assetVersions, publicAssetHeaders } from "./asset-cache";

// jsdom gives the module an http URL, so the folder comes from __dirname.
const PUBLIC = resolve(__dirname, "../../public");

describe("the cache of the files in public/", () => {
  it("covers every folder of public/", () => {
    const folders = readdirSync(PUBLIC).filter((name) => statSync(join(PUBLIC, name)).isDirectory());
    expect([...PUBLIC_ASSET_DIRS].sort()).toEqual(folders.sort());
  });

  it("keeps an address without its version a week, never for good", () => {
    expect(PUBLIC_ASSET_CACHE).toBe("public, max-age=604800, stale-while-revalidate=2592000");
    expect(PUBLIC_ASSET_CACHE).not.toMatch(/immutable/);
  });

  it("keeps only the build's own version a year, by the later rule of each folder", () => {
    const rules = publicAssetHeaders(Object.fromEntries(PUBLIC_ASSET_DIRS.map((dir) => [dir, `${dir}-1`]))).filter((rule) => rule.source === "/stores/:path*");
    expect(rules).toEqual([
      { source: "/stores/:path*", headers: [{ key: "Cache-Control", value: PUBLIC_ASSET_CACHE }] },
      { source: "/stores/:path*", has: [{ type: "query", key: "v", value: "stores-1" }], headers: [{ key: "Cache-Control", value: VERSIONED_ASSET_CACHE }] },
    ]);
  });

  it("gives a folder a new version when a file of it changes, and leaves the others'", () => {
    const copy = mkdtempSync(join(tmpdir(), "assets-"));
    try {
      for (const dir of PUBLIC_ASSET_DIRS) cpSync(join(PUBLIC, "payments"), join(copy, dir), { recursive: true });
      const before = assetVersions(copy);
      expect(assetVersions(copy)).toEqual(before);
      writeFileSync(join(copy, "brand", readdirSync(join(copy, "brand"))[0]), "another picture");
      const { brand, ...others } = assetVersions(copy);
      expect(brand).not.toBe(before.brand);
      expect(others).toEqual(Object.fromEntries(Object.entries(before).filter(([dir]) => dir !== "brand")));
    } finally {
      rmSync(copy, { recursive: true, force: true });
    }
  });
});

describe("a page's cache", () => {
  it("is fresh for a minute, then shown at once to whoever comes back while the new one is fetched", () => {
    expect(PAGE_HEADERS.map((rule) => rule.source)).toEqual(["/:locale(ar|en)", "/:locale(ar|en)/:path*"]);
    for (const { headers } of PAGE_HEADERS) {
      expect(headers).toEqual([{ key: "Cache-Control", value: "public, max-age=60, s-maxage=60, stale-while-revalidate=86400" }]);
    }
  });
});

describe("the address of a picture", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("carries its folder's version", async () => {
    vi.stubEnv("ASSET_VERSIONS", JSON.stringify({ stores: "abc" }));
    vi.resetModules();
    const { asset } = await import("./asset");
    expect(asset("/stores/card/look-05-ar-desk.webp")).toBe("/stores/card/look-05-ar-desk.webp?v=abc");
    expect(asset("/robots.txt")).toBe("/robots.txt");
  });

  it("is never written by hand in a component", () => {
    const components = resolve(__dirname, "../components");
    for (const name of readdirSync(components).filter((file) => /(?<!\.test)\.tsx$/.test(file))) {
      const code = readFileSync(join(components, name), "utf8");
      expect(code, name).not.toMatch(/(?:src|srcSet)=(?:"|\{`)\/(?:brand|icons|stores|photos|product|integrations|payments)\//);
    }
  });
});
