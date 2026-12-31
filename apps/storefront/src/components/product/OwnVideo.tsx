"use client";

import { useState } from "react";

/**
 * A video the merchant uploaded, in a frame of its own shape: one filmed
 * upright stands upright, as a reel does (../page-renderer/VideoSection), not
 * small between two black bars. The file says its size with its first bytes;
 * until then the frame is the usual wide one. An upright one is no taller than
 * most of the screen, and narrows with that limit: held to the height alone it
 * would keep its width and stand between the bars again.
 */
export function OwnVideo({ src, type, label, pressed = false }: { src: string; type: string; label: string; /** The shopper already pressed play on its picture. */ pressed?: boolean }) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const tall = size !== null && size.height > size.width;
  return (
    <video
      controls
      autoPlay={pressed}
      playsInline
      preload="metadata"
      aria-label={label}
      // The metadata may be in before this component is: read then too.
      ref={(video) => {
        if (video && video.videoWidth > 0 && size === null) setSize({ width: video.videoWidth, height: video.videoHeight });
      }}
      onLoadedMetadata={(e) => {
        const { videoWidth: width, videoHeight: height } = e.currentTarget;
        if (width > 0 && height > 0) setSize({ width, height });
      }}
      style={size ? { aspectRatio: `${size.width} / ${size.height}`, maxWidth: tall ? `min(24rem, ${((80 * size.width) / size.height).toFixed(2)}vh)` : undefined } : undefined}
      className={`mx-auto block w-full rounded-2xl border border-line bg-black ${size ? "" : "aspect-video"}`}
    >
      <source src={src} type={type} />
    </video>
  );
}
