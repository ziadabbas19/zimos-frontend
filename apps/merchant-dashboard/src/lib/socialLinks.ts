import type { SocialLinkKey } from "@store-builder/api-client";
import { toWhatsAppNumber } from "./whatsapp";

/** Where each network keeps a page, for a merchant who writes only its name. */
const PROFILE: Record<SocialLinkKey, (name: string) => string> = {
  facebook: (name) => `https://www.facebook.com/${name}`,
  instagram: (name) => `https://www.instagram.com/${name}`,
  tiktok: (name) => `https://www.tiktok.com/@${name}`,
  whatsapp: (name) => `https://wa.me/${name}`,
  youtube: (name) => `https://www.youtube.com/@${name}`,
  snapchat: (name) => `https://www.snapchat.com/add/${name}`,
  x: (name) => `https://x.com/${name}`,
};

/** A web address written without its https://: "facebook.com/nile", "www.nile.com", "wa.me/20…". */
const BARE_ADDRESS = /^(?:www\.|m\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|me|net|org|co|be|eg|sa|ly|link|store|shop)(?:[/?#]\S*)?$/i;

/**
 * What a merchant writes for a social page, as the full link the API stores:
 * the link itself, the same without its https://, the page's name ("@nile"),
 * or a phone number for WhatsApp. "" for an empty field, null when it is none
 * of these, so the field can say so instead of the whole save being refused.
 */
export function socialLink(key: SocialLinkKey, written: string): string | null {
  const value = written.trim();
  if (value === "") return "";
  if (/\s/.test(value) && key !== "whatsapp") return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      return new URL(value).hostname.includes(".") ? value : null;
    } catch {
      return null;
    }
  }
  if (key === "whatsapp") {
    const number = /^[+\d\s()٠-٩۰-۹-]+$/.test(value) ? toWhatsAppNumber(value) : null;
    if (number) return PROFILE.whatsapp(number);
    return BARE_ADDRESS.test(value) ? `https://${value}` : null;
  }
  if (!value.startsWith("@") && BARE_ADDRESS.test(value)) return `https://${value}`;
  const name = value.replace(/^@/, "");
  return /^[\w.-]+$/.test(name) ? PROFILE[key](name) : null;
}
