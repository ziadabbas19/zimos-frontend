import { AD_PLATFORM_PIXEL_IDS, isAdPlatformPixel, type TrackingPixelPlatform } from "@store-builder/api-client";

/**
 * What each platform's ID looks like. The patterns are the backend's
 * (trackingPixelService.PLATFORMS), so a bad ID is caught before the request.
 */
export const PLATFORM_META: Record<TrackingPixelPlatform, { name: string; pattern: RegExp; example: string }> = {
  meta: { name: "Meta (Facebook & Instagram)", pattern: /^\d{5,20}$/, example: "123456789012345" },
  tiktok: { name: "TikTok", pattern: /^[A-Z0-9]{10,30}$/, example: "C4ABCDEF1234567890" },
  snapchat: { name: "Snapchat", pattern: /^[a-f0-9-]{20,40}$/i, example: "1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d" },
  google: { name: "Google (GA4 / Ads)", pattern: /^(G|AW|GT)-[A-Z0-9]{4,20}$/, example: "G-ABC123XYZ" },
  gtm: { name: "Google Tag Manager", pattern: /^GTM-[A-Z0-9]{4,12}$/, example: "GTM-ABC1234" },
  clarity: { name: "Microsoft Clarity", pattern: /^[a-z0-9]{6,20}$/, example: "abcd1234ef" },
  pinterest: { name: "Pinterest", pattern: /^\d{10,16}$/, example: "2612345678901" },
  // X, Taboola, Outbrain, Kwai, Reddit, Microsoft Ads.
  ...AD_PLATFORM_PIXEL_IDS,
};

/** The platforms behind the API's extra_pixels: offered only while their switch is on (lib/features AD_PIXELS_ENABLED). */
export const isExtraPlatform = (platform: TrackingPixelPlatform) => platform === "pinterest" || isAdPlatformPixel(platform);

/** A platform's name, or its id for one this dashboard does not know yet. */
export function platformName(platform: string): string {
  return PLATFORM_META[platform as TrackingPixelPlatform]?.name ?? platform;
}

/** The letter a platform with no logo in components/brandIcons is drawn with: the first of its id. */
export function platformLetter(platform: string): string {
  return platform.charAt(0).toUpperCase() || "?";
}
