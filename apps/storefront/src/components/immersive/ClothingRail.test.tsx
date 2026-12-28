import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { StoreContextProvider } from "@/lib/StoreContext";
import { ClothingRail } from "./ClothingRail";

/* The clothing rail (look 23) runs the way the page reads: its places, its arrow keys and its pointer. */

const WIDTH = 1200;
const ITEMS = ["Shirt", "Coat", "Tee"].map((name) => ({ id: name, name, image: `https://media.example.com/${name}.png` }));

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  // Less motion asked for: every piece snaps to its place.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), media: query, addEventListener: () => {}, removeEventListener: () => {} }));
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(WIDTH);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue({ left: 0, top: 0, right: WIDTH, bottom: 500, width: WIDTH, height: 500, x: 0, y: 0, toJSON: () => ({}) });
});
afterEach(cleanup);

function hang(locale: "ar" | "en") {
  render(
    <StoreContextProvider locale={locale} store={null}>
      <ClothingRail items={ITEMS} />
    </StoreContextProvider>
  );
  const pieces = [...document.querySelectorAll<HTMLElement>("[data-garment]")];
  const left = (piece: HTMLElement) => Number(/translate3d\((-?[\d.]+)px/.exec(piece.style.transform)![1]);
  const middle = (piece: HTMLElement) => left(piece) + parseFloat(piece.style.width) / 2;
  const front = () => document.querySelector("[data-garment][data-front]")?.getAttribute("aria-label");
  return { pieces, middle, front, stage: document.querySelector<HTMLElement>("[data-stage]")! };
}

describe("the clothing rail", () => {
  it("hangs its first piece at the right in Arabic and at the left in English", () => {
    const ar = hang("ar");
    const places = ar.pieces.map(ar.middle);
    expect(places[0]).toBeGreaterThan(places[1]);
    expect(places[1]).toBeGreaterThan(places[2]);
    cleanup();
    const en = hang("en");
    const mirrored = en.pieces.map(en.middle);
    expect(mirrored[0]).toBeLessThan(mirrored[1]);
    mirrored.forEach((place, i) => expect(place).toBeCloseTo(WIDTH - places[i], 1));
  });

  it("goes from the first piece to the second with the arrow that points at it", () => {
    for (const [locale, onward, back] of [["ar", "ArrowLeft", "ArrowRight"], ["en", "ArrowRight", "ArrowLeft"]] as const) {
      const { pieces, front, stage } = hang(locale);
      fireEvent.focus(pieces[0]);
      expect(front()).toBe("Shirt");
      fireEvent.keyDown(stage, { key: onward });
      expect(front(), locale).toBe("Coat");
      fireEvent.keyDown(stage, { key: back });
      expect(front(), locale).toBe("Shirt");
      cleanup();
    }
  });

  it("turns the piece that is under the pointer", () => {
    for (const locale of ["ar", "en"] as const) {
      const { pieces, middle, front, stage } = hang(locale);
      // jsdom's plain event has no pointer type; React reads it off the native event.
      const move = new MouseEvent("pointermove", { bubbles: true, clientX: middle(pieces[2]), clientY: 100 });
      Object.defineProperty(move, "pointerType", { value: "mouse" });
      fireEvent(stage, move);
      expect(front(), locale).toBe("Tee");
      cleanup();
    }
  });
});
