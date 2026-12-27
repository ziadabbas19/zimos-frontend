import { VIDEO_EMBED_MIME, type StorefrontProduct } from "@store-builder/api-client";
import { parseVideoSource } from "@store-builder/api-client/video-embed";
import { VideoSection } from "../page-renderer/lazy";
import { OwnVideo } from "./OwnVideo";

/**
 * The product's videos (media entries of type video/*, http(s) only), in order:
 * uploaded files, and links to a video on Facebook, Instagram… (`embed`), which
 * are drawn only when their address is one this store knows how to play.
 */
export function productVideos(product: Pick<StorefrontProduct, "media">): Array<{ url: string; type: string; embed?: boolean; poster?: string | null }> {
  const list = Array.isArray(product.media) ? (product.media as unknown[]) : [];
  const out: Array<{ url: string; type: string; embed?: boolean; poster?: string | null }> = [];
  for (const entry of list) {
    if (!entry || typeof entry !== "object") continue;
    const o = entry as Record<string, unknown>;
    const type = typeof o.mimeType === "string" ? o.mimeType : "";
    const url = typeof o.url === "string" ? o.url.trim() : "";
    if (type === VIDEO_EMBED_MIME) {
      const poster = typeof o.posterUrl === "string" && /^https?:\/\//i.test(o.posterUrl) ? o.posterUrl : null;
      if (parseVideoSource(url).ok) out.push({ url, type, embed: true, poster });
    } else if (type.startsWith("video/") && /^https?:\/\//i.test(url)) out.push({ url, type });
  }
  return out;
}

/**
 * The merchant's product video(s), under the gallery: inline, muted until played, never autoplaying.
 * A phone may show them after the price and the buy buttons instead (`themeSettings.videoAfterBuy`,
 * app/store-sections.css), several as a row to swipe.
 */
export function ProductVideos({
  product,
  label,
  cover,
  words,
}: {
  product: Pick<StorefrontProduct, "media">;
  label: string;
  /** The product's picture, for a linked video with no cover of its own. */
  cover?: string | null;
  words: { playVideo: string; noVideo: string; watchOn: (site: string) => string };
}) {
  const videos = productVideos(product);
  if (videos.length === 0) return null;
  return (
    <div className="zt-pdp-videos mt-4 space-y-3">
      {videos.map((v) =>
        v.embed ? (
          <VideoSection
            key={v.url}
            url={v.url}
            cover={v.poster ?? cover}
            playLabel={words.playVideo}
            videoLabel={label}
            noVideoLabel={words.noVideo}
            watchOnSites={{ facebook: words.watchOn("Facebook"), instagram: words.watchOn("Instagram") }}
          />
        ) : (
          <OwnVideo key={v.url} src={v.url} type={v.type} label={label} />
        )
      )}
    </div>
  );
}
