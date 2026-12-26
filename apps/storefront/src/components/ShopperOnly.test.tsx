import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const segment = vi.hoisted(() => ({ current: null as string | null }));
vi.mock("next/navigation", () => ({ useSelectedLayoutSegment: () => segment.current }));

import { ShopperOnly } from "./ShopperOnly";

afterEach(cleanup);

const draw = (page: string | null, inEditor = false) => {
  segment.current = page;
  render(<ShopperOnly inEditor={inEditor}>Wait, before you go</ShopperOnly>);
  return screen.queryByText("Wait, before you go") !== null;
};

describe("what opens over a store's page by itself", () => {
  it("is drawn on a shopper's page", () => {
    expect(draw(null)).toBe(true);
    cleanup();
    expect(draw("products")).toBe(true);
  });

  it("never covers the website editor's canvas: its preview page, or a store page in its view", () => {
    expect(draw("preview")).toBe(false);
    expect(draw("products", true)).toBe(false);
  });
});
