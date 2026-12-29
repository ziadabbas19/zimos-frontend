import type { HomeCopy } from "@/content/home";
import { SectionHead } from "./section-head";

/**
 * What merchants say, under their own name and store. There are none to
 * print yet, so the section is not drawn: it appears with the first one
 * written in content/home (`stories.items`), once its merchant has agreed to
 * be named.
 */
export function Stories({ copy }: { copy: HomeCopy["stories"] }) {
  if (copy.items.length === 0) return null;

  return (
    <section className="lz-sec" aria-labelledby="stories-heading" data-section="stories">
      <div className="lz-in">
        <SectionHead id="stories-heading" heading={copy.heading} />
        <div className="zm-stories">
          {copy.items.map((story) => (
            <figure key={story.name}>
              <blockquote>
                <p>{story.quote}</p>
              </blockquote>
              <figcaption>
                <b>{story.name}</b>
                <a href={story.href}>{story.store}</a>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
