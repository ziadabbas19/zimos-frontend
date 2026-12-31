import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../../landing.css";
import "../../plans.css";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { Faq } from "@/components/faq";
import { LivePlans } from "@/components/live-plans";
import { PricesComingSoon } from "@/components/plan-cards";
import { PaymentNote, payPerOrderQuestions } from "@/components/pricing";
import { Service } from "@/components/service";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { container } from "@/components/ui";
import { getPublicOffer } from "@/lib/plans";
import { pageMetadata } from "@/lib/seo";

type Params = { params: Promise<{ locale: string }> };

// Prices come from the API: the page is rebuilt at most every minute, the
// browser reads them again on every visit (components/live-plans.tsx), and
// it renders "coming soon" (not an error) when the API can't be reached.
export const revalidate = 60;

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { pricing } = getDictionary(locale);
  return pageMetadata({ locale, path: "/pricing", title: pricing.pageTitle, description: pricing.pageDescription });
}

/**
 * Every plan on offer with its prices (monthly and yearly, in its currency),
 * trial, limits and features, in the page's HTML; the pay-per-order plan with
 * its questions while the API sends it; the way payment works; and what ZIMOS
 * is and sells.
 */
export default async function PricingPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const offer = await getPublicOffer();
  const payPerOrder = offer?.payPerOrder ?? null;

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section aria-labelledby="pricing-page-heading" className="bg-paper py-16 sm:py-24" data-section="pricing">
          <div className={container}>
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold text-primary">{dict.pricing.kicker}</p>
              <h1 id="pricing-page-heading" className="mt-3 text-4xl font-bold text-ink sm:text-5xl">
                {dict.pricing.pageHeading}
              </h1>
              <p className="mt-4 text-lg leading-relaxed text-pretty text-ink-soft">
                {payPerOrder ? dict.pricing.payPerOrder.pageIntro : dict.pricing.pageIntro}
              </p>
            </div>

            <div className="mt-10">
              <LivePlans
                initial={offer}
                copy={dict.pricing}
                locale={locale}
                idPrefix="pricing-page"
                headingLevel={2}
                empty={<PricesComingSoon copy={dict.pricing} />}
              />
            </div>
            <PaymentNote copy={dict.pricing} locale={locale} />
          </div>
        </section>
        {payPerOrder ? (
          <Faq copy={payPerOrderQuestions(payPerOrder, dict.pricing, dict.faq.contactLink, locale)} locale={locale} />
        ) : null}
        <Service copy={dict.service} payPerOrder={Boolean(payPerOrder)} />
      </main>
      <SiteFooter copy={dict.footer} brand={dict.brand} locale={locale} />
    </>
  );
}
