import { describe, expect, it } from "vitest";
import { createSpeedMeter, watchPageSpeed } from "./pageSpeed";

describe("the speed of a page load", () => {
  it("takes the last largest paint, and says nothing of what it did not measure", () => {
    const meter = createSpeedMeter();
    expect(meter.read()).toEqual({});
    meter.paint(800);
    meter.paint(1900.6);
    expect(meter.read()).toEqual({ lcp: 1901 });
  });

  it("adds up shifts close together and keeps the worst burst", () => {
    const meter = createSpeedMeter();
    meter.shiftsSeen();
    expect(meter.read()).toEqual({ cls: 0 });
    meter.shift(0.05, 100);
    meter.shift(0.04, 600);
    meter.shift(0.03, 5_000);
    expect(meter.read()).toEqual({ cls: 0.09 });
  });

  it("reads a press by its longest event, and lets one slow press in fifty go", () => {
    const meter = createSpeedMeter();
    meter.press(1, 60);
    meter.press(1, 240);
    meter.press(2, 90);
    expect(meter.read()).toEqual({ inp: 240 });
    for (let id = 3; id <= 50; id++) meter.press(id, 50);
    expect(meter.read()).toEqual({ inp: 90 });
  });

  it("is silent in a browser that cannot measure", () => {
    expect(watchPageSpeed()()).toBeNull();
  });
});
