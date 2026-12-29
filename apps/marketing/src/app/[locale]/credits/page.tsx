import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getHome } from "@/content/home";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { pageMetadata, titleOf } from "@/lib/seo";
import { GALLERY_LOOKS, SHOT_CREDITS } from "@/lib/store-shots";

type Params = { params: Promise<{ locale: string }> };

/** The site's other free resources: the icons (components/icons.tsx, signs.tsx) and the typeface (app/fonts.ts). */
const RESOURCES = [
  { name: "Phosphor Icons", href: "https://phosphoricons.com", licence: "MIT" },
  { name: "Lucide", href: "https://lucide.dev", licence: "ISC" },
  { name: "Alexandria", href: "https://fonts.google.com/specimen/Alexandria", licence: "SIL Open Font License 1.1" },
];

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { credits } = getDictionary(locale);
  return pageMetadata({ locale, path: "/credits", title: titleOf(credits.title), description: credits.description, type: "article" });
}

const link = "text-primary underline underline-offset-2";

/**
 * The credit each store design's licence asks for wherever it is shown
 * (lib/store-shots.ts SHOT_CREDITS, every imported look on the site; ZIMOS's
 * own designs ask for none), then the icons
 * and fonts the site uses. Linked from every page's footer.
 */
export default async function CreditsPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { credits } = dict;
  const { templateLabel } = getHome(locale).templates;

  return (
    <>
      <SiteHeader />
      <main id="main" className="lz-page">
        <div className="lz-in lz-in--text">
          <article>
            <h1 className="lz-title">{credits.title}</h1>
            <p className="mt-6 text-lg leading-relaxed text-pretty text-ink">{credits.intro}</p>

            <section aria-labelledby="credits-templates" className="mt-10">
              <h2 id="credits-templates" className="lz-h3">
                {credits.templatesHeading}
              </h2>
              <p className="mt-3 leading-relaxed text-pretty text-ink-soft">{credits.templatesLead}</p>
              <ul className="mt-3 grid gap-2 leading-relaxed text-ink-soft">
                {[...GALLERY_LOOKS].filter((look) => SHOT_CREDITS[look]).sort().map((look) => {
                  const { name, author, href, licence, licenceHref } = SHOT_CREDITS[look];
                  return (
                    <li key={look}>
                      {templateLabel.replace("{n}", look)}:{" "}
                      <bdi lang="en" dir="ltr">
                        {name} by{" "}
                        <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
                          {author}
                        </a>{" "}
                        (
                        {licenceHref ? (
                          <a href={licenceHref} target="_blank" rel="noopener noreferrer" className={link}>
                            {licence}
                          </a>
                        ) : (
                          licence
                        )}
                        )
                      </bdi>
                    </li>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="credits-resources" className="mt-10">
              <h2 id="credits-resources" className="lz-h3">
                {credits.resourcesHeading}
              </h2>
              <ul className="mt-3 grid gap-2 leading-relaxed text-ink-soft">
                {RESOURCES.map(({ name, href, licence }) => (
                  <li key={name}>
                    <bdi lang="en" dir="ltr">
                      <a href={href} target="_blank" rel="noopener noreferrer" className={link}>
                        {name}
                      </a>{" "}
                      ({licence})
                    </bdi>
                  </li>
                ))}
              </ul>
            </section>
          </article>
        </div>
      </main>
      <SiteFooter copy={dict.footer} brand={dict.brand} locale={locale} />
    </>
  );
}
