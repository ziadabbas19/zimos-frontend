import { socialLinksOf, textIn } from "@store-builder/ui/platform-info";
import { SocialLinks } from "@store-builder/ui/social-links";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionary";
import { getPlatformSettings } from "@/lib/platform-settings";
import { companyDetails, isFilledIn } from "@/lib/policies";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeToggle } from "./theme-toggle";
import { ZimosLogo } from "./zimos-logo";

/**
 * The footer of every page. The logo and the tagline, and across from
 * them the two ways to reach ZIMOS and its accounts
 * (packages/ui/src/social-links), but for WhatsApp, which the contact page
 * has (the owner, 2026-12-29); under them the links, grouped; then the ©
 * line, the language and the theme, and last the legal entity with its
 * address and registrations (src/lib/policies.ts). The commercial
 * registration shows once it has a number: until then the contact and terms
 * pages say how it stands. `#section` links go to the home page's sections in
 * the active language. The © year is computed at render.
 *
 * With PLATFORM_SETTINGS_ENABLED on, the tagline, the contact details, the
 * social accounts, the name in the © line, its words and the legal entity
 * come from the console (lib/platform-settings.ts), each falling back to the
 * values above when it was never saved or the API can't be reached.
 */
export async function SiteFooter({
  copy,
  brand,
  locale,
}: {
  copy: Dictionary["footer"];
  brand: Dictionary["brand"];
  locale: Locale;
}) {
  const year = new Date().getFullYear();
  const settings = await getPlatformSettings();
  const company = companyDetails(locale, settings);
  const tagline = textIn(settings?.footer?.tagline, locale, brand.tomorrow);
  const rights = textIn(settings?.footer?.rights, locale, copy.rights);
  const name = settings?.company?.platformName ?? brand.name;
  const registered = /\p{Nd}/u.test(company.registration);

  return (
    <footer className="lz-foot">
      <div className="lz-in">
        <div className="lz-foot__top">
          <div className="lz-foot__brand">
            <ZimosLogo height={32} />
            <p>{tagline}</p>
          </div>
          <div className="lz-foot__say">
            <div className="lz-foot__reach">
              {isFilledIn(company.email) ? (
                <a href={`mailto:${company.email}`} dir="ltr">
                  {company.email}
                </a>
              ) : null}
              {isFilledIn(company.phone) ? (
                <a href={`tel:${company.phone.replace(/[^\d+]/g, "")}`} dir="ltr">
                  {company.phone}
                </a>
              ) : null}
            </div>
            <SocialLinks locale={locale} links={socialLinksOf(settings).filter((link) => link.platform !== "whatsapp")} />
          </div>

        </div>

        <nav className="lz-foot__nav" aria-label={copy.navLabel}>
          {copy.groups.map((group) => (
            <div key={group.title}>
              <h2 className="lz-foot__t">{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href.startsWith("http") ? link.href : `/${locale}${link.href}`}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="lz-foot__end">
          <p>
            © {year} {name} · {rights}
          </p>
          <div className="lz-foot__set">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <p className="lz-foot__legal">
            <span>{company.legalName}</span> <span>{company.address}</span>{" "}
            {registered ? (
              <span>
                {copy.registration} <bdi>{company.registration}</bdi>
              </span>
            ) : null}{" "}
            <span>
              {copy.taxRegistration} <bdi>{company.taxRegistration}</bdi>
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
