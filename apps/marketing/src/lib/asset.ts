/** Set by next.config.ts from the files themselves (lib/asset-cache.ts assetVersions); empty under test. */
const VERSIONS: Record<string, string> = JSON.parse(process.env.ASSET_VERSIONS || "{}");

/**
 * The address of a file of public/, with its folder's version: a browser then
 * keeps it a year without asking again (lib/asset-cache.ts). Every picture the
 * pages draw goes through here.
 */
export function asset(path: string): string {
  const version = VERSIONS[path.split("/")[1]];
  return version ? `${path}?v=${version}` : path;
}
