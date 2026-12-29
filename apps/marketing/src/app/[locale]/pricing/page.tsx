import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../../plans.css";
import { getHome } from "@/content/home";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";
import { Faq } from "@/components/faq";
import { LivePlans } from "@/components/live-plans";
import { PricesComingSoon } from "@/components/plan-cards";
import { PaymentNote, payPerOrderQuestions } from "@/components/pricing";
import { Service } from "@/components/service";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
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
        <section className="lz-page" aria-labelledby="pricing-page-heading" data-section="pricing">
          <div className="lz-in">
            <header className="lz-head">
              <h1 className="lz-title" id="pricing-page-heading">
                {dict.pricing.pageHeading}
              </h1>
              <p className="lz-lead">{payPerOrder ? dict.pricing.pageIntroPerOrder : dict.pricing.pageIntro}</p>
            </header>
            <LivePlans
              initial={offer}
              copy={dict.pricing}
              locale={locale}
              idPrefix="pricing-page"
              headingLevel={2}
              whole
              empty={<PricesComingSoon copy={dict.pricing} />}
            />
            <PaymentNote copy={dict.pricing} locale={locale} />
          </div>
        </section>
        {payPerOrder ? (
          <Faq
            heading={dict.pricing.payPerOrder.faq.heading}
            contactLink={getHome(locale).faq.contactLink}
            items={payPerOrderQuestions(payPerOrder, dict.pricing, locale)}
            locale={locale}
          />
        ) : null}
        <Service copy={dict.service} payPerOrder={Boolean(payPerOrder)} />
      </main>
      <SiteFooter copy={dict.footer} brand={dict.brand} locale={locale} />
    </>
  );
}
