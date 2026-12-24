// Writes the help assistant's answers (src/components/help: helpTopics.ts, and
// helpReplies.ts when a second file is named) out for the API, whose assistant
// answers from the same text. Run it from this folder when they change, with
// the backend's files:
//
//   node scripts/export-help-guides.mjs ../../../src/modules/assistant/guides.json ../../../src/modules/assistant/answers.json
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer } from "vite";

const [target, answersTarget] = process.argv.slice(2);
if (!target) {
  console.error("Say where to write it: node scripts/export-help-guides.mjs <guides.json> [answers.json]");
  process.exit(1);
}
const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true } });
try {
  const { ALL_HELP_QUESTIONS } = await vite.ssrLoadModule("/src/components/help/helpTopics.ts");
  const guides = ALL_HELP_QUESTIONS.map(({ id, topic, question, steps, to }) => ({ id, topic, question, steps, to }));
  writeFileSync(resolve(target), JSON.stringify(guides, null, 2) + "\n");
  console.log(`${guides.length} guides written to ${resolve(target)}`);
  if (answersTarget) {
    const { ALL_HELP_REPLIES } = await vite.ssrLoadModule("/src/components/help/helpReplies.ts");
    // Only what is true of every dashboard: an answer behind a switch may be about a page that is off there.
    const answers = ALL_HELP_REPLIES.filter((reply) => reply.topic !== "chat" && reply.when === undefined).map(({ id, question, answer }) => ({ id, question, answer }));
    writeFileSync(resolve(answersTarget), JSON.stringify(answers, null, 2) + "\n");
    console.log(`${answers.length} answers written to ${resolve(answersTarget)}`);
  }
} finally {
  await vite.close();
}
