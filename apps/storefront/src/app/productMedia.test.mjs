import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const page = readFileSync(new URL("./store/[workspaceId]/products/[idOrSlug]/page.tsx", import.meta.url), "utf8");

test("a product with many pictures never makes its page wider than a phone", () => {
  const media = /className="(zt-pdp-media[^"]*)"/.exec(page);
  assert.ok(media, "the pictures' column is there");
  assert.ok(media[1].split(" ").includes("min-w-0"));
});
