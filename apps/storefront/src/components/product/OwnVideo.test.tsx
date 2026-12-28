import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OwnVideo } from "./OwnVideo";

afterEach(cleanup);

function load(width: number, height: number) {
  render(<OwnVideo src="https://media.example.com/v.mp4" type="video/mp4" label="How it fits" />);
  const video = screen.getByLabelText("How it fits") as HTMLVideoElement;
  expect(video.className).toContain("aspect-video");
  Object.defineProperties(video, { videoWidth: { value: width }, videoHeight: { value: height } });
  fireEvent.loadedMetadata(video);
  return video;
}

describe("a video on the product page", () => {
  it("stands upright when it was filmed upright", () => {
    const video = load(1080, 1920);
    expect(video.style.aspectRatio).toBe("1080 / 1920");
    // Narrow enough for its own height to fit on the screen: no bars beside it.
    expect(video.style.maxWidth).toBe("min(24rem, 45.00vh)");
    expect(video.style.maxHeight).toBe("");
    expect(video.className).not.toContain("aspect-video");
  });

  it("keeps the page's width when it is wide", () => {
    const video = load(1920, 1080);
    expect(video.style.aspectRatio).toBe("1920 / 1080");
    expect(video.style.maxWidth).toBe("");
  });
});
