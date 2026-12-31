import { join } from "node:path";
import type { NextConfig } from "next";
import { PAGE_HEADERS, assetVersions, publicAssetHeaders } from "./src/lib/asset-cache";

const versions = assetVersions(join(__dirname, "public"));

const nextConfig: NextConfig = {
  // The site imports `@store-builder/ui` subpaths only — the footer's and
  // the contact page's social links, shared with the dashboard, and the
  // theme switch's circle (theme-reveal), shared with the storefront. The
  // package ships TypeScript source, so Next compiles it, as apps/storefront does.
  transpilePackages: ["@store-builder/ui"],

  // What the pages ask for the files of public/ with (src/lib/asset.ts).
  env: { ASSET_VERSIONS: JSON.stringify(versions) },

  // A year of cache for those files, a week without their version, and a page
  // shown at once to whoever comes back (src/lib/asset-cache.ts);
  // /_next/static keeps Next's own Cache-Control.
  async headers() {
    return [...PAGE_HEADERS, ...publicAssetHeaders(versions)];
  },
};

export default nextConfig;
