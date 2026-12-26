import type { ReactNode } from "react";
import { StoreLink } from "@/components/StoreRoute";
import type { FooterFeature, FooterFeatureIcon } from "@/lib/xsLayout";

const cut = { fillRule: "evenodd" } as const;

const ICONS: Record<FooterFeatureIcon, ReactNode> = {
  truck: (
    <>
      <path d="M3.5 5H13a1.5 1.5 0 0 1 1.5 1.5v9H2v-9A1.5 1.5 0 0 1 3.5 5Z" />
      <path {...cut} d="M15.5 8.5h3.2c.45 0 .87.22 1.13.58l2 2.83c.11.16.17.35.17.55V15a.5.5 0 0 1-.5.5h-6v-7Zm1.5 1.5v2.5h3.4L18.7 10H17Z" />
      <circle cx="6.5" cy="18.2" r="2.2" />
      <circle cx="17.6" cy="18.2" r="2.2" />
    </>
  ),
  eye: (
    <>
      <path {...cut} d="M12 5C6.5 5 2.7 9.4 1.6 11.4a1.3 1.3 0 0 0 0 1.2C2.7 14.6 6.5 19 12 19s9.3-4.4 10.4-6.4a1.3 1.3 0 0 0 0-1.2C21.3 9.4 17.5 5 12 5Zm0 3.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z" />
      <circle cx="12" cy="12" r="1.7" />
    </>
  ),
  swap: (
    <g fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12a8 8 0 0 1-13.7 5.6M4 12a8 8 0 0 1 13.7-5.6M17.8 2.8v3.8H14M6.2 21.2v-3.8H10" />
    </g>
  ),
  chat: (
    <path
      {...cut}
      d="M12 3C6.8 3 2.75 6.7 2.75 11.2c0 2.4 1.15 4.55 3 6.05L5 21l4.1-1.95c.93.23 1.9.35 2.9.35 5.2 0 9.25-3.7 9.25-8.2S17.2 3 12 3Zm-4 9.4a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm4 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z"
    />
  ),
  shield: <path {...cut} d="M12 2.5 4 5.5v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10v-6l-8-3Zm-1.2 13.2-3.5-3.5 1.6-1.6 1.9 1.9 4.3-4.3 1.6 1.6-5.9 5.9Z" />,
  gift: <path d="M3 8.5h8.2V12H3V8.5Zm9.8 0H21V12h-8.2V8.5ZM4.2 13.5h7v7H5.7a1.5 1.5 0 0 1-1.5-1.5v-5.5Zm8.6 0h7V19a1.5 1.5 0 0 1-1.5 1.5h-5.5v-7ZM12 7.5S10.8 3 8.2 3a2.2 2.2 0 0 0 0 4.5H12Zm0 0S13.2 3 15.8 3a2.2 2.2 0 0 1 0 4.5H12Z" />,
};

/** The row of what the store promises along the top of an imported template's footer (`footer.features`, lib/xsLayout). */
export function XsFooterStrip({ features }: { features: FooterFeature[] }) {
  return (
    <ul className="xs-footer__strip">
      {features.map((feature, i) => {
        const inside = (
          <>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden focusable={false}>
              {ICONS[feature.icon]}
            </svg>
            <span>{feature.label}</span>
          </>
        );
        return (
          <li key={i}>
            {!feature.href ? (
              <div>{inside}</div>
            ) : /^https?:/i.test(feature.href) ? (
              <a href={feature.href} target="_blank" rel="noopener noreferrer">
                {inside}
              </a>
            ) : (
              <StoreLink href={feature.href}>{inside}</StoreLink>
            )}
          </li>
        );
      })}
    </ul>
  );
}
