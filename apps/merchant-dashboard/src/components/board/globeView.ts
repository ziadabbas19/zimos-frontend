import type { LonLat } from "./globeData";

const RAD = Math.PI / 180;

/** The drawing's own ball: this share of half its height. */
export const BALL = 0.8;

type Rgb = [number, number, number];
/** The ball in each look: white with the brand's land by day, midnight blue by night. */
export const LOOKS: Record<"light" | "dark", { dark: number; baseColor: Rgb; mapColor: Rgb; glowColor: Rgb; visit: Rgb; order: Rgb }> = {
  light: { dark: 0, baseColor: [1, 1, 1], mapColor: [0.18, 0.36, 0.95], glowColor: [0.93, 0.95, 1], visit: [0.05, 0.62, 0.9], order: [0.96, 0.6, 0.08] },
  dark: { dark: 1, baseColor: [0.16, 0.22, 0.42], mapColor: [0.55, 0.68, 1], glowColor: [0.1, 0.14, 0.3], visit: [0.36, 0.88, 1], order: [1, 0.76, 0.29] },
};

/**
 * Where a place is on a ball of radius 1 looked at from above `from`: x to the
 * right, y up, and depth toward the eye (behind the ball below zero). The same
 * turn the drawing makes, worked out here because the labels are ours to place.
 */
export function project([lon, lat]: LonLat, from: { lon: number; lat: number }): { x: number; y: number; depth: number } {
  const turn = (lon - from.lon) * RAD;
  const [cos, sin] = [Math.cos(lat * RAD), Math.sin(lat * RAD)];
  const [tiltCos, tiltSin] = [Math.cos(from.lat * RAD), Math.sin(from.lat * RAD)];
  return {
    x: cos * Math.sin(turn),
    y: tiltCos * sin - tiltSin * cos * Math.cos(turn),
    depth: tiltSin * sin + tiltCos * cos * Math.cos(turn),
  };
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export const clearOf = (box: Box, others: readonly Box[]): boolean =>
  others.every((other) => box.right <= other.left || box.left >= other.right || box.bottom <= other.top || box.top >= other.bottom);
