import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { KpiCard } from "./KpiCard";

/** The figure as the card draws it, and the share of the card's width its size is held to. */
function draw(value: ReactNode) {
  const { container, unmount } = renderWithProviders(<KpiCard label="Received" value={value} />);
  const figure = container.querySelector<HTMLElement>("[data-slot=figure]")!;
  const style = figure.getAttribute("style") ?? "";
  const drawn = { oneLine: figure.className.includes("whitespace-nowrap"), share: Number(/([\d.]+)cqi/.exec(style)?.[1] ?? NaN), box: figure.parentElement!.className };
  unmount();
  return drawn;
}

describe("a stat card's figure", () => {
  it("is written smaller the longer it is, on one line, so an amount never runs past the card", () => {
    const long = draw("240,012.50 ج.م.");
    const short = draw("6,901 ج.م.");
    expect(long).toMatchObject({ oneLine: true });
    expect(long.box).toContain("@container");
    expect(long.share).toBeLessThan(short.share);
    // Eight digits at 0.7em each and the currency run 8.24em: whole inside the card at this size.
    expect((long.share / 100) * 8.24).toBeLessThanOrEqual(1);
  });

  it("reads an amount inside a bdi, and leaves anything else as it is", () => {
    expect(draw(<bdi dir="ltr">EGP 240,012.50</bdi>).share).toBe(draw("EGP 240,012.50").share);
    expect(draw(<span>Two lines of words</span>)).toMatchObject({ oneLine: false, share: NaN });
  });
});
