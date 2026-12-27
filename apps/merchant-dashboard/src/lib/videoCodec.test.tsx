// A .tsx file only to run under jsdom (the "screens" project): it needs File.
import { describe, expect, it } from "vitest";
import { isHevcVideo } from "./videoCodec";

const bytes = (text: string) => [...text].map((c) => c.charCodeAt(0));
const box = (name: string, body: string) => {
  const size = 8 + body.length;
  return [0, 0, size >> 8, size & 255, ...bytes(name), ...bytes(body)];
};
const video = (...boxes: number[][]) => new File([new Uint8Array(boxes.flat())], "clip.mp4", { type: "video/mp4" });

describe("isHevcVideo", () => {
  it("finds the codec in the tracks, wherever they stand in the file", async () => {
    expect(await isHevcVideo(video(box("ftyp", "isom"), box("moov", "..trak..hvc1.."), box("mdat", "x")))).toBe(true);
    expect(await isHevcVideo(video(box("ftyp", "isom"), box("mdat", "x".repeat(300)), box("moov", "..hev1..")))).toBe(true);
  });

  it("does not take the pictures' own bytes for a codec", async () => {
    expect(await isHevcVideo(video(box("ftyp", "isom"), box("mdat", "..hvc1.."), box("moov", "..avc1..")))).toBe(false);
  });

  it("says nothing about a file it cannot read", async () => {
    expect(await isHevcVideo(new File(["not a video at all"], "a.mp4"))).toBe(false);
    expect(await isHevcVideo(new File([], "a.mp4"))).toBe(false);
  });
});
