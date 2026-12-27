import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import type { ReactNode } from "react";

vi.mock("../lazy", () => ({
  XsBannerRow: ({ autoplay, children }: { autoplay: boolean; children: ReactNode }) => <div data-row={autoplay ? "moving" : "slider"}>{children}</div>,
  XsProductGrid: () => null,
  XsSlider: ({ slides }: { slides: { video?: string | null }[] }) => <div data-videos={slides.map((s) => s.video ?? "none").join(" ")} />,
}));

import { XsElement } from "./index";

const items = [{ image: "https://cdn.example.com/a.jpg", title: "Bags" }, { image: "https://cdn.example.com/b.jpg", title: "Shoes" }];
const draw = (props: Record<string, unknown>) =>
  render(<>{XsElement({ type: "xs_banners", props: { look: "24", items, ...props }, ctx: { locale: "en" } as never })}</>).container;

describe("xs_banners on a phone and on a computer", () => {
  it("is drawn once, the same everywhere, until a phone is given its own layout", () => {
    const container = draw({ layout: "slider" });
    expect(container.querySelectorAll("[data-row]")).toHaveLength(1);
    expect(container.querySelector(".xs-only-phone")).toBeNull();
    expect(draw({ layout: "grid", phoneLayout: "grid" }).querySelector(".xs-only-phone")).toBeNull();
  });

  it("draws each layout for its own screens when they differ", () => {
    const container = draw({ layout: "grid", phoneLayout: "moving" });
    expect(container.querySelector(".xs-only-wide .xs-banners__grid")).toBeTruthy();
    expect(container.querySelector(".xs-only-wide [data-row]")).toBeNull();
    expect(container.querySelector('.xs-only-phone [data-row="moving"]')).toBeTruthy();
    expect(container.querySelectorAll('[data-xs-item="items.0"]')).toHaveLength(2);
  });

  it("does not split a band whose first layout was never chosen from one set to a grid", () => {
    expect(draw({ phoneLayout: "grid" }).querySelector(".xs-only-phone")).toBeNull();
  });
});

describe("a slide's background video", () => {
  it("is an uploaded MP4 or WebM, and nothing else", () => {
    const slide = (video?: string) => ({ image: "https://cdn.example.com/a.jpg", video });
    const slides = [slide("https://cdn.example.com/a.mp4"), slide("https://www.instagram.com/reel/x"), slide("javascript:x.mp4"), slide()];
    const { container } = render(<>{XsElement({ type: "xs_slider", props: { look: "24", slides }, ctx: { locale: "en" } as never })}</>);
    expect(container.querySelector("[data-videos]")?.getAttribute("data-videos")).toBe("https://cdn.example.com/a.mp4 none none none");
  });
});
