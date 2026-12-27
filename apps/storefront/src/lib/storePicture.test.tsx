import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { XsPicture } from "@/components/xs/XsPicture";
import { storePictureAt, storeSrcSet } from "./storePicture";
import { xsBackground } from "./xsPicture";

vi.mock("./imageOrigins", () => ({ isOptimizableImage: (src: string) => src.startsWith("https://media.example.com/") }));

afterEach(cleanup);

const OWN = "https://media.example.com/a/b.jpg";
const at = (width: number) => `/_next/image?url=${encodeURIComponent(OWN)}&w=${width}&q=75`;

describe("a merchant's upload in a template's band", () => {
  it("comes in copies on the store's media address only, and only where the band says how wide it is", () => {
    const { container, rerender } = render(<XsPicture src={OWN} alt="" sizes="50vw" />);
    const img = () => container.querySelector("img")!;
    expect(img().getAttribute("srcset")).toContain(`${at(640)} 640w`);
    expect(img().getAttribute("sizes")).toBe("50vw");
    expect(img().getAttribute("src")).toBe(OWN);
    rerender(<XsPicture src={OWN} alt="" />);
    expect(img().hasAttribute("srcset")).toBe(false);
    rerender(<XsPicture src="https://elsewhere.example.com/b.jpg" alt="" sizes="50vw" />);
    expect(img().hasAttribute("srcset")).toBe(false);
    expect(storeSrcSet("https://elsewhere.example.com/b.jpg", "50vw")).toBeNull();
  });

  it("is painted at the screen's size, a phone's smaller", () => {
    expect(storePictureAt(OWN, 1920)).toBe(at(1920));
    expect(xsBackground(OWN, "10% 90%")).toEqual({
      backgroundImage: `url("${at(1920)}")`,
      "--xs-bg-phone": `url("${at(1200)}")`,
      backgroundPosition: "10% 90%",
    });
  });
});
