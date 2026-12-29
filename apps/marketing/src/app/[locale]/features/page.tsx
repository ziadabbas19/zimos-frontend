import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "./features.css";
import { FEATURE_SECTION_IDS, getFeatures } from "@/content/features";
import { getHome } from "@/content/home";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { FeatureSection } from "@/components/feature-section";
import { FeaturesNav } from "@/components/features-nav";
import { FinalCta } from "@/components/final-cta";
import { Arrow } from "@/components/icons";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { pageMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

// Rebuilt at most every 5 minutes: the footer reads the platform's details
// from the API (lib/platform-settings.ts).
export const revalidate = 300;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { meta } = getFeatures(locale);
  return pageMetadata({ locale, path: "/features", title: meta.title, description: meta.description });
}

/**
 * Everything a merchant gets (content/features), to look something up in: the
 * subjects and a search that stay in reach, a list of features for each, and
 * the closing band.
 */
export default async function FeaturesPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const copy = getFeatures(locale);
  const sections = FEATURE_SECTION_IDS.map((id) => ({
    id,
    label: copy.sections[id].label,
    title: copy.sections[id].title,
  }));

  return (
    <>
      <SiteHeader />
      <main id="main" className="ft-page">
        <div className="lz-page">
          <header className="lz-in ft-top">
            <h1 className="lz-title">{copy.hero.heading}</h1>
            <p className="lz-lead">{copy.hero.body}</p>
            <Link className="lz-link" href={`/${locale}/pricing`}>
              {copy.hero.plansLink}
              <Arrow size={18} className="lz-arrow" />
            </Link>
          </header>

          <div className="lz-in ft-in">
            <FeaturesNav key={locale} sections={sections} copy={copy.bar} />
            <div id="ft-list">
              {FEATURE_SECTION_IDS.map((id) => (
                <FeatureSection key={id} id={id} copy={copy} locale={locale} />
              ))}
            </div>
          </div>
        </div>

        <FinalCta copy={getHome(locale).final} locale={locale} />
      </main>
      <SiteFooter copy={dict.footer} brand={dict.brand} locale={locale} />
    </>
  );
}
