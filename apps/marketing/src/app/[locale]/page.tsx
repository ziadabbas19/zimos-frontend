import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { socialLinksOf } from "@store-builder/ui/platform-info";
// After home.css: the plan cards' own rules win over the page's resets.
import "../home.css";
import "../plans.css";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { ConnectShow } from "@/components/connect-show";
import { FeatureGrid } from "@/components/feature-grid";
import { Hero } from "@/components/hero";
import { HomeEffects } from "@/components/home-effects";
import { HomeFaq } from "@/components/home-faq";
import { HomeFinal } from "@/components/home-final";
import { HomeFooter } from "@/components/home-footer";
import { HomeHeader } from "@/components/home-header";
import { DashboardShow, OrderJourney, StoreLab, StoreShowcase } from "@/components/home-lazy";
import { HomePricing } from "@/components/home-pricing";
import { OrderSum } from "@/components/order-sum";
import { StartSteps } from "@/components/start-steps";
import { WorksWith } from "@/components/works-with";
import { getPlatformSettings } from "@/lib/platform-settings";
import { homeJsonLd, jsonLdScript, pageMetadata } from "@/lib/seo";

/**
 * The landing (app/home.css, every rule under `.zm`), in the order a
 * merchant decides in (the owner, 2026-11-14: the stores first, and a flow
 * that sells): a night-blue opening with real stores on real devices, the
 * platforms strip, then nine numbered sections — the stores themselves,
 * each one to open and look through; a small store to try; what a merchant
 * gets, a tool for every stage of a sale; three steps to a live store; an
 * order's road from the ad to the profit, and its sum; real screens of the
 * dashboard; what a store is joined to, with the chat that runs it; what it
 * costs, with the plans read from the API; and the questions — then the
 * closing band.
 *
 * Mostly server-rendered: the header, and (each in a chunk of its own,
 * components/home-lazy.tsx) the stores gallery, the store to try, the order's
 * journey, the dashboard, the tools, the chat and the plans are client
 * components; the questions and the closing band need no script. What is
 * under the opening is laid out when it is near, and all of it for a link to
 * a section (lib/whole-page-script.ts). The motion starts once the page is
 * idle (components/home-effects.tsx).
 */

// Rebuilt at most every minute: the plans and the footer's platform details
// come from the API (lib/plans.ts, lib/platform-settings.ts). The browser
// reads the plans again on every visit besides (components/use-live-offer.ts).
export const revalidate = 60;

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { meta } = getDictionary(locale);
  return pageMetadata({ locale, path: "", title: meta.title, description: meta.description });
}

export default async function MarketingHome({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const dict = getDictionary(locale);
  // The part only the server draws is not sent to the browser a second time.
  const { back, ...journey } = dict.journey;
  // The same social accounts the footer shows (the console's when saved).
  const settings = await getPlatformSettings();
  const jsonLd = homeJsonLd({ description: dict.meta.description, socialLinks: socialLinksOf(settings) });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(jsonLd) }} />
      <div className="zm">
        <i className="zm-prog" aria-hidden />
        <HomeHeader />
        <main id="main">
          <Hero copy={dict.hero} locale={locale} />
          <WorksWith copy={dict.integrations} />
          <StoreShowcase copy={dict.templates} locale={locale} />
          <StoreLab copy={dict.lab} locale={locale} />
          <FeatureGrid locale={locale} startCta={dict.finalCta.primaryCta} />
          <StartSteps copy={dict.start} />
          <OrderJourney copy={journey} locale={locale}>
            <OrderSum copy={{ sum: journey.sum, back }} locale={locale} />
          </OrderJourney>
          <DashboardShow copy={dict.dashboard} locale={locale} />
          <ConnectShow copy={dict.connect} locale={locale} />
          <HomePricing copy={dict.pricing} trust={dict.trust} locale={locale} />
          <HomeFaq copy={dict.faq} locale={locale} />
          <HomeFinal copy={dict.finalCta} />
        </main>
        <HomeFooter copy={dict.footer} brand={dict.brand} locale={locale} />
        <HomeEffects />
      </div>
    </>
  );
}
