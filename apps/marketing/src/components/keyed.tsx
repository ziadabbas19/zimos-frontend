import { Fragment } from "react";

/**
 * A line of the page's words with the ones that carry it marked in the copy,
 * `**like this**`: they are drawn in the page's blue among the softer rest
 * (`.lz-key`), so a reader going down the page fast still reads what each
 * part is for. One mark to a line, two at most: with more, none stands out.
 */
export function Keyed({ text }: { text: string }) {
  return text.split("**").map((part, i) => (i % 2 ? <b key={i} className="lz-key">{part}</b> : <Fragment key={i}>{part}</Fragment>));
}
