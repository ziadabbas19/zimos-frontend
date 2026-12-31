import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/** A page's words come from its Arabic and English table: none are written straight into the markup. */

const SRC = join(process.cwd(), "src");
const FILES = ["pages", "components"].flatMap((dir) =>
  readdirSync(join(SRC, dir), { recursive: true })
    .map((name) => String(name).replaceAll("\\", "/"))
    .filter((name) => name.endsWith(".tsx") && !name.includes(".test."))
    .map((name) => `${dir}/${name}`)
);

/** `<Th>Store</Th>`, `title="Audit log"`: a capital and at least three letters, so a code or a unit is let through. */
const TAG_TEXT = />\s*([A-Z][a-z]{2,}[^<>{}=;]*?)\s*<\//g;
const PROP_TEXT = /\s(?:title|label|description|hint|message|placeholder|aria-label|confirmLabel|legend)="([A-Z][a-z]{2,}[^"]*)"/g;
// Names and keys, the same in both languages.
const NAMES = /^(Esc|Zimos|WhatsApp|Google|Facebook|Meta|TikTok|Instagram)\b/;

describe("the console's words", () => {
  it.each(FILES)("%s has none written in English only", (file) => {
    const source = readFileSync(join(SRC, file), "utf8");
    const found = [...source.matchAll(TAG_TEXT), ...source.matchAll(PROP_TEXT)].map((m) => m[1]).filter((text) => !NAMES.test(text));
    expect(found).toEqual([]);
  });
});
