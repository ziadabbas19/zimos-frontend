import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { socialLinksOf } from "@store-builder/ui/platform-info";
import "../home.css";
import "../order-money.css";
import "../plans.css";
import { getHome, type HomeCopy, type Question } from "@/content/home";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import type { Dictionary } from "@/i18n/dictionary";
import { Assistant } from "@/components/assistant";
import { DataSafety } from "@/components/data-safety";
import { Faq } from "@/components/faq";
import { FinalCta } from "@/components/final-cta";
import { GrowthTools } from "@/components/growth-tools";
import { Hero } from "@/components/hero";
import { HomePricing } from "@/components/home-pricing";
import { Integrations } from "@/components/integrations";
import { OrderJourney } from "@/components/order-journey";
import { ProductTour } from "@/components/product-tour";
import { SectionHead } from "@/components/section-head";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { StartSteps } from "@/components/start-steps";
import { StoreLab } from "@/components/store-lab";
import { StoreShowcase } from "@/components/store-showcase";
import { Stories } from "@/components/stories";
import { feeTiming, type PublicOffer } from "@/lib/plan-offer";
import { getPublicOffer } from "@/lib/plans";
import { getPlatformSettings } from "@/lib/platform-settings";
import { homeJsonLd, jsonLdScript, pageMetadata } from "@/lib/seo";

/**
 * The landing, in the order a store is lived with (the owner, 2026-12-29):
 * its design (every template, a name and a colour to try, how its customers
 * pay), what it sells (what raises an order, one order from its ad to its
 * profit), what it is run with (the dashboard, the tools it is joined to, a
 * chat, whose the data is), and last how to open one, what it costs and what
 * is left to ask. One dark ground among them, for the order's money; what the
 * features page lists is left to it.
 *
 * Every word is in content/home, every figure of the sample store in
 * lib/sample-store.ts, and every price from the API. Mostly server-rendered:
 * the header, the stores, the tools, the templates, the tour and the plans are
 * client components, each whole in the HTML and in its place there. Behind a
 * Suspense boundary, to hydrate later, React would write them at the end of
 * the document and hide them until a script moves them up: a link to one
 * (/ar#pricing) then found it too late and left the reader at the top.
 */

// Rebuilt at most every minute: the plans and the footer's platform details
// come from the API (lib/plans.ts, lib/platform-settings.ts). The browser
// reads the plans again on every visit besides (components/use-live-offer.ts).
export const revalidate = 60;

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { meta } = getHome(locale);
  return pageMetadata({ locale, path: "", title: meta.title, description: meta.description });
}

/** The page's questions; while pay per order is on offer, when its fee is taken follows the one on paying (the third). */
function questionsOf(copy: HomeCopy["faq"], offer: PublicOffer | null, pricing: Dictionary["pricing"]): Question[] {
  const plan = offer?.payPerOrder;
  if (!plan) return copy.items;
  const fee = { question: copy.orderFee, answer: pricing.payPerOrder.faq.whenTaken[feeTiming(plan)] };
  return [...copy.items.slice(0, 3), fee, ...copy.items.slice(3)];
}

export default async function MarketingHome({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const copy = getHome(locale);
  const dict = getDictionary(locale);
  // The same social accounts the footer shows (the console's when saved).
  const [settings, offer] = await Promise.all([getPlatformSettings(), getPublicOffer()]);
  const socialLinks = socialLinksOf(settings);
  const jsonLd = homeJsonLd({ description: copy.meta.description, socialLinks });
  // Beside a thing only some plans have, their names (components/plan-tag.tsx).
  const notes = { offer, label: dict.pricing.onPlans, locale };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <SiteHeader />
      <main id="main">
        <Hero copy={copy.hero} templates={copy.templates} locale={locale} offer={offer} />
        <StoreShowcase copy={copy.templates} locale={locale} />
        <StoreLab lab={copy.lab} payments={copy.payments} locale={locale} />
        <GrowthTools copy={copy.growth} locale={locale} notes={notes} />
        <OrderJourney copy={copy.journey} locale={locale} />
        <section className="lz-sec zm-tour" id="dashboard" aria-labelledby="dashboard-heading" data-section="tour">
          <div className="lz-in">
            <SectionHead id="dashboard-heading" heading={copy.tour.heading} lead={copy.tour.lead} />
            <ProductTour copy={copy.tour} locale={locale} />
          </div>
        </section>
        <Integrations copy={copy.integrations} notes={notes} />
        <Assistant copy={copy.assistant} locale={locale} notes={notes} />
        <DataSafety copy={copy.safety} locale={locale} notes={notes} />
        <Stories copy={copy.stories} />
        <StartSteps copy={copy.start} />
        <HomePricing copy={copy.pricing} words={dict.pricing} offer={offer} locale={locale} />
        <Faq heading={copy.faq.heading} contactLink={copy.faq.contactLink} items={questionsOf(copy.faq, offer, dict.pricing)} locale={locale} />
        <FinalCta copy={copy.final} locale={locale} />
      </main>
      <SiteFooter copy={dict.footer} brand={dict.brand} locale={locale} />
    </>
  );
}
