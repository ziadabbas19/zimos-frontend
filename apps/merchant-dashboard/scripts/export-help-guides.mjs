// Writes the help assistant's answers (src/components/help/helpTopics.ts) out
// for the API, whose assistant answers from the same text. Run it from this
// folder when they change, with the backend's file:
//
//   node scripts/export-help-guides.mjs ../../../src/modules/assistant/guides.json
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";

const target = process.argv[2];
if (!target) {
  console.error("Say where to write it: node scripts/export-help-guides.mjs <guides.json>");
  process.exit(1);
}
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
try {
  const { ALL_HELP_QUESTIONS } = await vite.ssrLoadModule("/src/components/help/helpTopics.ts");
  const guides = ALL_HELP_QUESTIONS.map(({ id, topic, question, steps, to }) => ({ id, topic, question, steps, to }));
  writeFileSync(resolve(target), JSON.stringify(guides, null, 2) + "\n");
  console.log(`${guides.length} guides written to ${resolve(target)}`);
} finally {
  await vite.close();
}
