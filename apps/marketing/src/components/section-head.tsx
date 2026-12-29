import { Keyed } from "./keyed";

/** A section's title and the line under it. The section names itself by the title: `aria-labelledby` its `id`. */
export function SectionHead({ id, heading, lead }: { id: string; heading: string; lead?: string }) {
  return (
    <header className="lz-head">
      <h2 className="lz-h" id={id}>
        {heading}
      </h2>
      {lead ? <p className="lz-lead">
          <Keyed text={lead} />
        </p> : null}
    </header>
  );
}
