import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";

/*
 * The loading shape of a product's photo. The server draws it with the photo,
 * so it stands in the page until the scripts arrive: a photo that is already
 * there must not wait under it.
 */

import { ProductGallery } from "./ProductGallery";

const PHOTOS = ["https://media.example.com/a.jpg", "https://media.example.com/b.jpg"];
const frame = (root: ParentNode) => root.querySelector<HTMLElement>(".zt-gallery-frame")!;
const shape = (root: ParentNode) => frame(root).querySelector<HTMLElement>(".animate-pulse");

beforeAll(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

describe("a product photo's loading shape", () => {
  it("is drawn under the photo in the server's page, not over it", () => {
    const page = document.createElement("div");
    page.innerHTML = renderToStaticMarkup(<ProductGallery images={PHOTOS} name="Bag" />);
    const photo = frame(page).querySelector("img")!;
    // Two positioned boxes with no z-index paint in the order they are written: the photo is the later one.
    expect(shape(page)!.className).toContain("absolute");
    expect(shape(page)!.compareDocumentPosition(photo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(photo.classList.contains("relative")).toBe(true);
    expect(`${shape(page)!.className} ${photo.className}`).not.toMatch(/(^|\s)-?z-/);
  });

  it("goes once the photo has arrived, and shows again, without the last photo over it, for the next one", () => {
    render(<ProductGallery images={PHOTOS} name="Bag" />);
    const first = frame(document).querySelector("img")!;
    fireEvent.load(first);
    expect(shape(document)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Bag — 2/2" }));
    const second = frame(document).querySelector("img")!;
    expect(second.getAttribute("src")).toBe(PHOTOS[1]);
    expect(second).not.toBe(first);
    expect(shape(document)).not.toBeNull();
  });
});

describe("a product's video on its first photo", () => {
  const VIDEO = { url: "https://media.example.com/v.mp4", type: "video/mp4" };
  const play = () => screen.queryByRole("button", { name: "تشغيل الفيديو: Bag" });

  it("waits under the photo for a press, then plays in its place", () => {
    render(<ProductGallery images={PHOTOS} name="Bag" videos={[VIDEO]} />);
    expect(frame(document).querySelector("img")!.getAttribute("src")).toBe(PHOTOS[0]);
    expect(document.querySelector("video")).toBeNull();

    fireEvent.click(play()!);
    const video = document.querySelector("video")!;
    expect(video.autoplay).toBe(true);
    expect(frame(document).querySelector("img")).toBeNull();
  });

  it("gives the photo back with a press on its thumbnail, and has no play button on the others", () => {
    render(<ProductGallery images={PHOTOS} name="Bag" videos={[VIDEO]} />);
    fireEvent.click(play()!);
    fireEvent.click(screen.getByRole("button", { name: "Bag — 1/2" }));
    expect(document.querySelector("video")).toBeNull();
    expect(play()).not.toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Bag — 2/2" }));
    expect(play()).toBeNull();
  });

  it("still opens the photo full size from outside the play button", () => {
    render(<ProductGallery images={PHOTOS} name="Bag" videos={[VIDEO]} />);
    fireEvent.click(frame(document).querySelector("img")!);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("plays a linked video at once, without a second cover to press", async () => {
    render(<ProductGallery images={PHOTOS} name="Bag" videos={[{ url: "https://www.instagram.com/reel/DepFdc8gU-l/", type: "video/x-embed", embed: true }]} />);
    fireEvent.click(play()!);
    await waitFor(() => expect(frame(document).querySelector("iframe")).not.toBeNull());
    expect(play()).toBeNull();
  });
});
