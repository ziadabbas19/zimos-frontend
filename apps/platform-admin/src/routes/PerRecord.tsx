import { Fragment, type ReactNode } from "react";
import { useParams } from "react-router-dom";

/**
 * A page about one record, made afresh for each record. The router keeps the
 * same page on screen when only the id in the address changes (a link, Back),
 * so an amount or a reply typed for one record would wait in the next one's form.
 */
export function PerRecord({ children }: { children: ReactNode }) {
  return <Fragment key={JSON.stringify(useParams())}>{children}</Fragment>;
}
