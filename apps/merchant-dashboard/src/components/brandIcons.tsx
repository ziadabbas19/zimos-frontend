import { forwardRef } from "react";
import {
  siClaude,
  siCursor,
  siFacebook,
  siGooglesheets,
  siInstagram,
  siLoom,
  siMake,
  siMeta,
  siN8n,
  siPinterest,
  siReddit,
  siShopify,
  siSnapchat,
  siTiktok,
  siVimeo,
  siWhatsapp,
  siX,
  siYoutube,
  siZapier,
} from "simple-icons";
import type { LucideIcon } from "lucide-react";

/**
 * One coloured shape of a logo. `currentColor` is a black logo: it turns light
 * in the dark theme. `shift` moves the shape, for a logo with its edge in
 * another colour; `glow` fills it from the brand's `glow` instead of `fill`.
 */
export type BrandPath = { fill: string; d: string; outlined?: boolean; shift?: [x: number, y: number]; glow?: boolean };
export interface Brand {
  name: string;
  viewBox: string;
  paths: BrandPath[];
  /** The colours of a logo that runs from one to the next, from its lower start corner outwards. */
  glow?: [offset: number, color: string][];
}

const brand = (name: string, icon: { path: string }, fill: string, outlined = false): Brand => ({
  name,
  viewBox: "0 0 24 24",
  paths: [{ fill, d: icon.path, outlined }],
});

// Left simple-icons after 15.x; the path is that version's (CC0).
const OPENAI =
  "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z";

/** Google's G in its four colours. */
const GOOGLE: Brand = {
  name: "Google",
  viewBox: "0 0 48 48",
  paths: [
    { fill: "#EA4335", d: "M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" },
    { fill: "#4285F4", d: "M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" },
    { fill: "#FBBC05", d: "M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" },
    { fill: "#34A853", d: "M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" },
  ],
};

/** The black note between its cyan and red edges. */
const TIKTOK: Brand = {
  name: "TikTok",
  viewBox: "-1 -1 26 26",
  paths: [
    { fill: "#25F4EE", d: siTiktok.path, shift: [-0.8, -0.7] },
    { fill: "#FE2C55", d: siTiktok.path, shift: [0.8, 0.7] },
    { fill: "currentColor", d: siTiktok.path },
  ],
};

const INSTAGRAM: Brand = {
  name: "Instagram",
  viewBox: "0 0 24 24",
  paths: [{ fill: "#D6249F", d: siInstagram.path, glow: true }],
  glow: [
    [0, "#FFD521"],
    [0.12, "#FFB700"],
    [0.45, "#F50000"],
    [0.65, "#D6249F"],
    [1, "#7638FA"],
  ],
};

const GOOGLE_TAG_MANAGER: Brand = {
  name: "Google Tag Manager",
  viewBox: "0 0 256 256",
  paths: [
    { fill: "#8AB4F8", d: "m150.262 245.516l-44.437-43.331l95.433-97.454l46.007 45.091z" },
    { fill: "#4285F4", d: "M150.45 53.938L106.176 8.731L9.36 104.629c-12.48 12.48-12.48 32.713 0 45.207l95.36 95.986l45.09-42.182l-72.654-76.407z" },
    { fill: "#8AB4F8", d: "m246.625 105.37l-96-96c-12.494-12.494-32.756-12.494-45.25 0s-12.495 32.757 0 45.252l96 96c12.494 12.494 32.756 12.494 45.25 0s12.495-32.757 0-45.251" },
    { fill: "#246FDB", d: "M127.265 193.458a31.273 31.273 0 1 1 0 62.546a31.273 31.273 0 1 1 0-62.546z" },
  ],
};

/** The three faces of Clarity's own mark (clarity.microsoft.com). */
const CLARITY: Brand = {
  name: "Microsoft Clarity",
  viewBox: "-1 -2.8 22 22",
  paths: [
    { fill: "#5DB4F1", d: "M10.0004 -1.00888L14.4827 6.67518L3.72505 9.7488L10.0004 -1.00888Z" },
    { fill: "#2470C9", d: "M3.72505 9.7488L20.758 17.4329L14.4827 6.67518L3.72505 9.7488Z" },
    { fill: "#154DA8", d: "M20.758 17.4329H-0.757812L3.72505 9.7488L20.758 17.4329Z" },
  ],
};

const MICROSOFT: Brand = {
  name: "Microsoft",
  viewBox: "0 0 256 256",
  paths: [
    { fill: "#F1511B", d: "M121.666 121.666H0V0h121.666z" },
    { fill: "#80CC28", d: "M256 121.666H134.335V0H256z" },
    { fill: "#00ADEF", d: "M121.663 256.002H0V134.336h121.663z" },
    { fill: "#FBBC09", d: "M256 256.002H134.335V134.336H256z" },
  ],
};

/**
 * The services the dashboard names, each found by a part of its code or
 * address ("facebook", "l.instagram.com", "google.com"). The first match wins.
 */
const BRANDS: [match: RegExp, brand: Brand][] = [
  [/claude|anthropic/, brand("Claude", siClaude, "#D97757")],
  [/chatgpt|openai/, { name: "ChatGPT", viewBox: "0 0 24 24", paths: [{ fill: "currentColor", d: OPENAI }] }],
  [/cursor/, brand("Cursor", siCursor, "currentColor")],
  [/whatsapp|^wa$|^wa\.me$/, brand("WhatsApp", siWhatsapp, "#25D366")],
  [/instagram|^ig$/, INSTAGRAM],
  [/facebook|^fb$/, brand("Facebook", siFacebook, "#0866FF")],
  [/^meta$/, brand("Meta", siMeta, "#0467DF")],
  [/tiktok/, TIKTOK],
  // A yellow ghost is lost on white without its outline.
  [/snapchat|^snap$/, brand("Snapchat", siSnapchat, "#FFFC00", true)],
  [/youtube|^youtu\.be$/, brand("YouTube", siYoutube, "#FF0000")],
  [/vimeo/, brand("Vimeo", siVimeo, "#1AB7EA")],
  [/^loom$/, brand("Loom", siLoom, "#625DF5")],
  [/shopify/, brand("Shopify", siShopify, "#7AB55C")],
  [/pinterest/, brand("Pinterest", siPinterest, "#BD081C")],
  [/reddit/, brand("Reddit", siReddit, "#FF4500")],
  [/^(x|x\.com|twitter)$/, brand("X", siX, "currentColor")],
  // Before Google and Microsoft: their products have marks of their own.
  [/^gtm$|tag.?manager/, GOOGLE_TAG_MANAGER],
  [/clarity/, CLARITY],
  [/google.?sheets/, brand("Google Sheets", siGooglesheets, "#34A853")],
  [/google/, GOOGLE],
  [/^microsoft$/, MICROSOFT],
  [/zapier/, brand("Zapier", siZapier, "#FF4F00")],
  [/^make$/, brand("Make", siMake, "#6D00CC")],
  [/n8n/, brand("n8n", siN8n, "#EA4B71")],
];

/** The brand a code, a name or an address belongs to; undefined for one with no logo here. */
export function brandOf(code: string): Brand | undefined {
  const key = code.trim().toLowerCase();
  return BRANDS.find(([match]) => match.test(key))?.[1];
}

/** A logo in the text colour around it, used like any icon of components/icons. */
const glyph = (name: string, path: string): LucideIcon => {
  const Glyph = forwardRef<SVGSVGElement, Parameters<LucideIcon>[0]>(function BrandGlyph(
    { size = 24, color = "currentColor", strokeWidth: _strokeWidth, absoluteStrokeWidth: _absolute, ...props },
    ref
  ) {
    return (
      <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width={size} height={size} fill={color} {...props}>
        <path d={path} />
      </svg>
    );
  });
  Glyph.displayName = name;
  return Glyph as LucideIcon;
};

export const IconWhatsApp = glyph("IconWhatsApp", siWhatsapp.path);
export const IconClaude = glyph("IconClaude", siClaude.path);
