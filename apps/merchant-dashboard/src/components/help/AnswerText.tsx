import type { ReactNode } from "react";

/** **Bold** inside a line; everything else is shown as it was written, never read as HTML. */
function withBold(line: string): ReactNode[] {
  return line.split(/(\*\*[^*]+\*\*)/).map((part, i) => (/^\*\*[^*]+\*\*$/.test(part) ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

const BULLET = /^\s*[-•]\s+/;
const NUMBER = /^\s*[\d٠-٩]+[.)-]\s+/;

/** The assistant's answer: paragraphs, "- " lists, numbered lists and **bold**. */
export function AnswerText({ text }: { text: string }) {
  const blocks: { kind: "p" | "ul" | "ol"; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const kind = BULLET.test(line) ? "ul" : NUMBER.test(line) ? "ol" : "p";
    const said = kind === "ul" ? line.replace(BULLET, "") : kind === "ol" ? line.replace(NUMBER, "") : line.trim();
    const last = blocks[blocks.length - 1];
    if (last && kind !== "p" && last.kind === kind) last.lines.push(said);
    else blocks.push({ kind, lines: [said] });
  }
  return (
    <div className="space-y-2 break-words">
      {blocks.map((block, i) => {
        const items = block.lines.map((line, n) => <li key={n}>{withBold(line)}</li>);
        if (block.kind === "ul")
          return (
            <ul key={i} className="list-disc space-y-1 ps-5 marker:text-primary">
              {items}
            </ul>
          );
        if (block.kind === "ol")
          return (
            <ol key={i} className="list-decimal space-y-1 ps-5 marker:font-semibold marker:text-primary">
              {items}
            </ol>
          );
        return (
          <p key={i} dir="auto">
            {withBold(block.lines[0])}
          </p>
        );
      })}
    </div>
  );
}
