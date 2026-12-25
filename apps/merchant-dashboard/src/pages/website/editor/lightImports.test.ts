import { describe, expect, it } from "vitest";

/**
 * The page editor's blocks (xsBlocks.ts, blocks.ts and the Arabic of both in
 * editorLocale.ts) are the heaviest data of the dashboard: about 60KB on the
 * wire. A page that only borrows a picker or a link from the editor or the
 * funnels must not bring them, and one import in the wrong file is enough to.
 */

const SOURCES = import.meta.glob<string>("/src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });
const HEAVY = [
  "/src/pages/website/editor/xsBlocks.ts",
  "/src/pages/website/editor/blocks.ts",
  "/src/pages/website/editor/editorLocale.ts",
  "/src/lib/search/siteIndex.ts",
];
const PAGES = [
  "/src/components/DashboardLayout.tsx",
  "/src/pages/website/WebsitePage.tsx",
  "/src/pages/website/StorePagesPage.tsx",
  "/src/pages/funnels/FunnelsPage.tsx",
  "/src/pages/discounts/DiscountsPage.tsx",
  "/src/pages/catalog/CollectionsPage.tsx",
  "/src/pages/catalog/ProductEditPage.tsx",
  "/src/pages/offers/CombosPage.tsx",
  "/src/pages/ai/AiStudioPage.tsx",
];

function fileOf(from: string, spec: string): string | undefined {
  if (!spec.startsWith("@/") && !spec.startsWith(".")) return undefined;
  const path = spec.startsWith("@/") ? `/src/${spec.slice(2)}` : new URL(spec, `file://${from}`).pathname;
  return [path, `${path}.ts`, `${path}.tsx`, `${path}/index.ts`, `${path}/index.tsx`].find((name) => name in SOURCES);
}

/** What a file brings with it: its imports and re-exports, but not types, nor what `import()` fetches later. */
function brings(file: string): string[] {
  const code = SOURCES[file].replace(/\/\*[\s\S]*?\*\//g, "");
  return Array.from(code.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?"([^"]+)"/gm), (match) => fileOf(file, match[1])).filter(
    (name): name is string => name !== undefined
  );
}

/** The files from `page` to the first heavy one it brings, or null. */
function wayToHeavy(page: string): string[] | null {
  const from = new Map<string, string | null>([[page, null]]);
  const queue = [page];
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (HEAVY.includes(file)) {
      const way: string[] = [];
      for (let step: string | null = file; step !== null; step = from.get(step) ?? null) way.unshift(step);
      return way;
    }
    for (const next of brings(file)) {
      if (from.has(next)) continue;
      from.set(next, file);
      queue.push(next);
    }
  }
  return null;
}

describe("pages outside the editor", () => {
  it.each(PAGES)("%s opens without the editor's blocks and the search's index", (page) => {
    expect(SOURCES[page]).toBeDefined();
    expect(wayToHeavy(page)).toBeNull();
  });

  it("would be told of one that does", () => {
    expect(wayToHeavy("/src/pages/website/editor/WebsiteEditorPage.tsx")).not.toBeNull();
    expect(wayToHeavy("/src/components/CommandPaletteWindow.tsx")).toContain("/src/lib/search/siteIndex.ts");
  });
});
