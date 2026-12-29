"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, otherLocale } from "@/i18n/config";
import { useI18n } from "@/i18n/provider";
import { keepPlaceOnClick } from "@/lib/keep-place";
import { Globe } from "./icons";

const localePrefix = new RegExp(`^/(${locales.join("|")})(?=/|$)`);

/** The other language, as short as it can be said: what the pill shows. */
const SHORT = { ar: "عربي", en: "EN" } as const;

/**
 * The language switch in the header, beside the theme switch: a globe (from
 * 480px) and the other language in one short word, to the same page in it, at
 * the same place (lib/keep-place.ts). Its full name is what a screen reader
 * hears. `prefetch={false}` keeps Next from fetching the other
 * language's page ahead of a click (the home page's header).
 */
export function LocalePill({ prefetch }: { prefetch?: boolean } = {}) {
  const { locale, dict } = useI18n();
  const pathname = usePathname() || `/${locale}`;
  const target = otherLocale(locale);
  const href = `/${target}${pathname.replace(localePrefix, "")}`;

  return (
    <Link
      href={href}
      prefetch={prefetch}
      scroll={false}
      onClick={(event) => keepPlaceOnClick(event, href)}
      hrefLang={target}
      lang={target}
      // What is shown first, then the language's own name, both in that language.
      aria-label={`${SHORT[target]} — ${dict.nav.switchLanguage}`}
      title={dict.nav.switchLanguage}
      className="lz-lang-pill"
    >
      <Globe size={20} />
      <span>{SHORT[target]}</span>
    </Link>
  );
}
