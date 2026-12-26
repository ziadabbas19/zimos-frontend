import { SOCIAL_ICONS } from "@store-builder/ui/social-links";
import type { SocialLinkKey } from "@store-builder/api-client";

const NAMES: Record<SocialLinkKey, string> = {
  facebook: "Facebook",
  instagram: "Instagram",
  tiktok: "TikTok",
  whatsapp: "WhatsApp",
  youtube: "YouTube",
  snapchat: "Snapchat",
  x: "X",
};

/** The one the shared marks (@store-builder/ui/social-links) do not have, drawn as they are. */
function SnapchatIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden focusable={false}>
      <path d="M12 3c-2.900 0-4.700 2-4.700 4.700v2.600L5.500 10c.2 1.400 1.300 1.800 1.700 2.200-.5 1.900-1.900 3.200-3.700 3.800.7 1.100 2 1.200 3 1.400l.6 1.400c1.400-.3 2.300.1 3.100.7 1.100.8 2.500.8 3.600 0 .8-.6 1.700-1 3.100-.7l.6-1.400c1-.2 2.300-.3 3-1.400-1.800-.6-3.200-1.900-3.700-3.800.4-.4 1.500-.8 1.700-2.200l-1.800.3V7.700C16.700 5 14.900 3 12 3Z" />
    </svg>
  );
}

const MARKS = { ...SOCIAL_ICONS, snapchat: SnapchatIcon };

/** The store's social links (settings → general), as a row of round links. */
export function SocialLinks({ links }: { links: Partial<Record<SocialLinkKey, string>> }) {
  const entries = (Object.keys(NAMES) as SocialLinkKey[]).filter((key) => links[key]);
  if (entries.length === 0) return null;
  return (
    <ul className="flex flex-wrap items-center justify-center gap-2">
      {entries.map((key) => {
        const Mark = MARKS[key];
        return (
          <li key={key}>
            <a
              href={links[key]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={NAMES[key]}
              title={NAMES[key]}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:border-primary hover:text-primary"
            >
              <Mark className="size-5" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
