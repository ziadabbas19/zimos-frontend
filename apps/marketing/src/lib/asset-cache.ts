import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * How long a browser keeps the files of public/ (next.config.ts headers()).
 *
 * The folders the pages draw from: logos, icons, store and dashboard captures,
 * photographs, platform and payment marks, sharing images. The pages ask for them with their folder's
 * version (lib/asset.ts, `?v=`), a hash of what is in it, so such an address
 * never shows anything else and is kept a year without asking again: a file
 * replaced under the same name has a new address in the next build.
 *
 * Only the version this build has is kept so. Any other — an address without
 * one (a sharing image, a link from elsewhere), or a page and a server of two
 * builds while one takes over from the other — is kept a week, then served
 * from cache while a fresh copy is fetched for up to thirty days more. Without
 * this Next sends `public, max-age=0`, and the browser asks again for every
 * picture on every visit.
 *
 * What is not here keeps Next's own policy: `/_next/static/*` (hashed names)
 * is `public, max-age=31536000, immutable` and cannot be changed, and the
 * pages keep their ISR `s-maxage`. Cloudflare in front of Railway passes the
 * origin's Cache-Control through as it is (checked 2026-11-15).
 */
export const PUBLIC_ASSET_DIRS = ["brand", "icons", "stores", "photos", "product", "integrations", "payments", "og"] as const;

export const PUBLIC_ASSET_CACHE = "public, max-age=604800, stale-while-revalidate=2592000";
export const VERSIONED_ASSET_CACHE = "public, max-age=31536000, immutable";

/** Each folder's version: a short hash of its files, their names and what is in them. */
export function assetVersions(publicDir: string): Record<string, string> {
  return Object.fromEntries(
    PUBLIC_ASSET_DIRS.map((dir) => {
      const hash = createHash("sha256");
      const files = readdirSync(join(publicDir, dir), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name).slice(publicDir.length).replaceAll("\\", "/"))
        .sort();
      for (const file of files) hash.update(file).update(readFileSync(join(publicDir, file)));
      return [dir, hash.digest("hex").slice(0, 10)];
    })
  );
}

/** The rules for next.config.ts `headers()`; where two match, the later one is sent. */
export function publicAssetHeaders(versions: Record<string, string>) {
  return PUBLIC_ASSET_DIRS.flatMap((dir) => [
    {
      source: `/${dir}/:path*`,
      headers: [{ key: "Cache-Control", value: PUBLIC_ASSET_CACHE }],
    },
    {
      source: `/${dir}/:path*`,
      has: [{ type: "query" as const, key: "v", value: versions[dir] }],
      headers: [{ key: "Cache-Control", value: VERSIONED_ASSET_CACHE }],
    },
  ]);
}

/**
 * A page itself: a minute, in the browser and at the edge. For a day after it
 * the browser shows the page it has at once and asks for the new one behind
 * it, so a second visit waits for nothing. The prices on it are asked for
 * again by the page as it opens, so nobody is left reading old ones.
 */
export const PAGE_CACHE = "public, max-age=60, s-maxage=60, stale-while-revalidate=86400";

export const PAGE_HEADERS = ["/:locale(ar|en)", "/:locale(ar|en)/:path*"].map((source) => ({
  source,
  headers: [{ key: "Cache-Control", value: PAGE_CACHE }],
}));
