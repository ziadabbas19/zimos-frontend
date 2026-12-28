import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
