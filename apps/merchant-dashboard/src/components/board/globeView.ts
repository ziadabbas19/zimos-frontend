import type { LonLat } from "./globeData";

const RAD = Math.PI / 180;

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
