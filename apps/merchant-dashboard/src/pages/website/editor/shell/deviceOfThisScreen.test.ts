import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceOfThisScreen } from "./useEditorLayout";

/** A screen `width` px wide, with a mouse or a finger. */
function screen(width: number, mouse: boolean) {
  // A logic test runs in node: the window is only what this gives it.
  vi.stubGlobal("window", {
    matchMedia: (query: string) => {
      const rem = /min-width: (\d+)rem/.exec(query);
      return { matches: rem ? width >= Number(rem[1]) * 16 : query === "(pointer: fine)" && mouse, media: query };
    },
  });
}

describe("deviceOfThisScreen", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("opens a computer on the desktop store, a narrow window on a computer included", () => {
    screen(1440, true);
    expect(deviceOfThisScreen()).toBe("desktop");
    screen(900, true);
    expect(deviceOfThisScreen()).toBe("desktop");
  });

  it("opens on the desktop store where there is no screen to ask", () => {
    expect(deviceOfThisScreen()).toBe("desktop");
  });

  it("opens a phone on the phone, and a tablet on the tablet", () => {
    screen(390, false);
    expect(deviceOfThisScreen()).toBe("phone");
    screen(820, false);
    expect(deviceOfThisScreen()).toBe("tablet");
  });
});
